from datetime import datetime, timezone

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.limiter import (
    check_and_assert_text_quota,
    check_and_assert_voice_quota,
    log_ai_usage,
)
from app.core.security import get_current_user
from app.db.models import (
    ClinicalScenario,
    ContentStatus,
    GradeStatus,
    User,
    VPMessage,
    VPSession,
)
from app.db.session import get_db
from app.schemas.api import (
    VoiceSessionRequest,
    VPCreateSessionRequest,
    VPMessageRequest,
)
from app.services.ai_gateway import AIGateway

router = APIRouter(prefix="/virtual-patient", tags=["Virtual Patient (F-06, F-07)"])


@router.get("/scenarios")
async def list_scenarios(db: AsyncSession = Depends(get_db)):
    res = await db.execute(
        select(ClinicalScenario).where(
            ClinicalScenario.status.in_([ContentStatus.APPROVED, ContentStatus.PUBLISHED])
        )
    )
    scenarios = res.scalars().all()
    return [
        {
            "id": s.id,
            "module_id": s.module_id,
            "title": s.title,
            "cefr_level": s.cefr_level.value,
            "patient_persona": s.patient_persona,
            "chief_complaint": s.chief_complaint,
            "expected_questions": s.expected_questions_json or [],
            "status": s.status.value,
        }
        for s in scenarios
    ]


@router.post("/sessions")
async def create_session(
    payload: VPCreateSessionRequest,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    sc_res = await db.execute(
        select(ClinicalScenario).where(ClinicalScenario.id == payload.scenario_id)
    )
    scenario = sc_res.scalar_one_or_none()
    if scenario is None:
        raise HTTPException(status_code=404, detail="Clinical scenario not found")

    if payload.mode == "voice":
        if not payload.voice_consent:
            raise HTTPException(
                status_code=400,
                detail="Voice recording consent is required for voice mode.",
            )
        await check_and_assert_voice_quota(db, current_user)
        current_user.voice_consent_granted = True
        current_user.voice_consent_at = datetime.now(timezone.utc)

    session = VPSession(
        user_id=current_user.id,
        scenario_id=scenario.id,
        mode=payload.mode,
        voice_consent=payload.voice_consent,
    )
    db.add(session)
    await db.flush()

    opening = f"Hello doctor, thank you for seeing me. {scenario.chief_complaint}."
    db.add(VPMessage(session_id=session.id, sender="patient", content=opening))
    await db.flush()

    return {
        "session_id": session.id,
        "scenario_title": scenario.title,
        "mode": session.mode,
        "opening_message": opening,
    }


@router.post("/sessions/{session_id}/message")
async def send_message(
    session_id: int,
    payload: VPMessageRequest,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    await check_and_assert_text_quota(db, current_user)
    s_res = await db.execute(select(VPSession).where(VPSession.id == session_id))
    session = s_res.scalar_one_or_none()
    if session is None or session.user_id != current_user.id:
        raise HTTPException(status_code=404, detail="Session not found")

    sc_res = await db.execute(
        select(ClinicalScenario).where(ClinicalScenario.id == session.scenario_id)
    )
    scenario = sc_res.scalar_one()

    gateway = AIGateway()
    if not await gateway.moderate(payload.content):
        raise HTTPException(status_code=400, detail="Message blocked by safety policy.")

    db.add(
        VPMessage(
            session_id=session.id,
            sender="student",
            content=payload.content,
            is_transcript=payload.is_transcript,
        )
    )

    ai_resp = await gateway.virtual_patient_reply(
        student_message=payload.content,
        scenario_facts=scenario.approved_facts_json,
        patient_persona=scenario.patient_persona,
        user_name=current_user.full_name,
    )
    db.add(VPMessage(session_id=session.id, sender="patient", content=ai_resp["reply"]))
    await log_ai_usage(
        db,
        user_id=current_user.id,
        feature="vp_chat",
        model=ai_resp["model"],
        provider_mode=ai_resp["provider_mode"],
        input_tokens=ai_resp["input_tokens"],
        output_tokens=ai_resp["output_tokens"],
        latency_ms=ai_resp["latency_ms"],
    )
    return ai_resp


@router.post("/sessions/{session_id}/evaluate")
async def evaluate_session(
    session_id: int,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    s_res = await db.execute(select(VPSession).where(VPSession.id == session_id))
    session = s_res.scalar_one_or_none()
    if session is None or session.user_id != current_user.id:
        raise HTTPException(status_code=404, detail="Session not found")

    msg_res = await db.execute(
        select(VPMessage).where(VPMessage.session_id == session.id, VPMessage.sender == "student")
    )
    student_msgs = [m.content for m in msg_res.scalars().all()]
    gateway = AIGateway()
    evaluation = await gateway.evaluate_vp_session(
        student_messages=student_msgs, mode=session.mode
    )

    session.evaluation_json = evaluation
    session.status = "evaluated"
    session.grade_status = GradeStatus.AI_PROVISIONAL

    await log_ai_usage(
        db,
        user_id=current_user.id,
        feature="vp_eval",
        model=evaluation["model"],
        provider_mode=evaluation["provider_mode"],
        input_tokens=180,
        output_tokens=220,
        voice_minutes=1.5 if session.mode == "voice" else 0.0,
    )
    return evaluation


@router.post("/voice-session")
async def create_voice_session(
    payload: VoiceSessionRequest,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    remaining_min = await check_and_assert_voice_quota(db, current_user)
    sc_res = await db.execute(
        select(ClinicalScenario).where(ClinicalScenario.id == payload.scenario_id)
    )
    scenario = sc_res.scalar_one_or_none()
    if scenario is None:
        raise HTTPException(status_code=404, detail="Scenario not found")

    gateway = AIGateway()
    try:
        info = await gateway.create_voice_session(
            scenario_title=scenario.title, voice_consent=payload.voice_consent
        )
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc

    info["remaining_voice_minutes"] = round(remaining_min, 1)
    return info
