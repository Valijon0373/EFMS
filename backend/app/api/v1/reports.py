from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.security import get_current_user, require_roles
from app.db.models import AIReport, AuditLog, User, UserRole
from app.db.session import get_db
from app.schemas.api import AIReportCreateRequest, AIReportUpdateRequest

router = APIRouter(prefix="/reports", tags=["AI Feedback Reports (F-12)"])


@router.post("", status_code=201)
async def create_report(
    payload: AIReportCreateRequest,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    report = AIReport(
        reporter_id=current_user.id,
        feature=payload.feature,
        reference_id=payload.reference_id,
        ai_output_excerpt=payload.ai_output_excerpt,
        reason=payload.reason,
        comment=payload.comment,
        status="open",
    )
    db.add(report)
    await db.flush()
    db.add(
        AuditLog(
            actor_id=current_user.id,
            action="ai_report.created",
            target=f"report:{report.id}",
            details_json={"feature": payload.feature, "reason": payload.reason},
        )
    )
    return {"id": report.id, "status": report.status}


@router.get("")
async def list_reports(
    current_user: User = Depends(
        require_roles(UserRole.MEDICAL_EXPERT, UserRole.TEACHER, UserRole.ADMIN)
    ),
    db: AsyncSession = Depends(get_db),
):
    res = await db.execute(select(AIReport).order_by(AIReport.id.desc()).limit(50))
    return [
        {
            "id": r.id,
            "feature": r.feature,
            "reason": r.reason,
            "ai_output_excerpt": r.ai_output_excerpt,
            "comment": r.comment,
            "status": r.status,
            "resolution_note": r.resolution_note,
            "created_at": r.created_at.isoformat(),
        }
        for r in res.scalars().all()
    ]


@router.patch("/{report_id}")
async def update_report(
    report_id: int,
    payload: AIReportUpdateRequest,
    current_user: User = Depends(require_roles(UserRole.MEDICAL_EXPERT, UserRole.ADMIN)),
    db: AsyncSession = Depends(get_db),
):
    res = await db.execute(select(AIReport).where(AIReport.id == report_id))
    report = res.scalar_one_or_none()
    if report is None:
        raise HTTPException(status_code=404, detail="Report not found")
    report.status = payload.status
    report.resolution_note = payload.resolution_note
    return {"id": report.id, "status": report.status}
