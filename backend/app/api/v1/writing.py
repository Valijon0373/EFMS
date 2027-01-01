from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.limiter import check_and_assert_text_quota, log_ai_usage
from app.core.security import get_current_user
from app.db.models import GradeStatus, User, WritingSubmission
from app.db.session import get_db
from app.schemas.api import WritingEvaluateRequest
from app.services.ai_gateway import AIGateway

router = APIRouter(prefix="/writing", tags=["Medical Writing (F-08)"])


@router.post("/evaluate")
async def evaluate_writing(
    payload: WritingEvaluateRequest,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    await check_and_assert_text_quota(db, current_user)
    gateway = AIGateway()
    if not await gateway.moderate(payload.body_text):
        raise HTTPException(status_code=400, detail="Submission blocked by safety policy.")

    feedback = await gateway.evaluate_writing(
        doc_type=payload.doc_type,
        body_text=payload.body_text,
        user_name=current_user.full_name,
    )
    submission = WritingSubmission(
        user_id=current_user.id,
        doc_type=payload.doc_type,
        title=payload.title.strip(),
        body_text=payload.body_text.strip(),
        ai_score=feedback["overall_score"],
        ai_feedback_json=feedback,
        grade_status=GradeStatus.AI_PROVISIONAL,
    )
    db.add(submission)
    await db.flush()

    await log_ai_usage(
        db,
        user_id=current_user.id,
        feature="writing_eval",
        model=feedback["model"],
        provider_mode=feedback["provider_mode"],
        input_tokens=feedback["input_tokens"],
        output_tokens=feedback["output_tokens"],
        latency_ms=feedback["latency_ms"],
    )
    return {
        "submission_id": submission.id,
        "grade_status": submission.grade_status.value,
        "feedback": feedback,
    }


@router.get("/submissions")
async def my_submissions(
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    res = await db.execute(
        select(WritingSubmission)
        .where(WritingSubmission.user_id == current_user.id)
        .order_by(WritingSubmission.id.desc())
    )
    items = res.scalars().all()
    return [
        {
            "id": s.id,
            "doc_type": s.doc_type,
            "title": s.title,
            "ai_score": s.ai_score,
            "teacher_score": s.teacher_score,
            "teacher_comment": s.teacher_comment,
            "grade_status": s.grade_status.value,
            "feedback": s.ai_feedback_json,
            "created_at": s.created_at.isoformat(),
        }
        for s in items
    ]
