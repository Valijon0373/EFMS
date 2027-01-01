from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.config import get_settings
from app.core.security import require_roles
from app.db.models import AIReport, AIUsage, AuditLog, User, UserRole
from app.db.session import get_db
from app.schemas.api import RoleUpdateRequest

router = APIRouter(prefix="/admin", tags=["Administration & Monitoring"])


@router.get("/overview")
async def admin_overview(
    current_user: User = Depends(require_roles(UserRole.ADMIN)),
    db: AsyncSession = Depends(get_db),
):
    settings = get_settings()
    total_users = int((await db.execute(select(func.count(User.id)))).scalar_one() or 0)
    open_reports = int(
        (
            await db.execute(select(func.count(AIReport.id)).where(AIReport.status == "open"))
        ).scalar_one()
        or 0
    )
    total_cost = float(
        (await db.execute(select(func.coalesce(func.sum(AIUsage.estimated_cost_usd), 0.0)))).scalar_one()
        or 0.0
    )
    total_tokens = int(
        (
            await db.execute(
                select(func.coalesce(func.sum(AIUsage.input_tokens + AIUsage.output_tokens), 0))
            )
        ).scalar_one()
        or 0
    )
    total_voice_min = float(
        (await db.execute(select(func.coalesce(func.sum(AIUsage.voice_minutes), 0.0)))).scalar_one()
        or 0.0
    )
    budget_pct = (
        round((total_cost / settings.MONTHLY_PROJECT_BUDGET_USD) * 100, 2)
        if settings.MONTHLY_PROJECT_BUDGET_USD > 0
        else 0.0
    )

    return {
        "total_users": total_users,
        "open_ai_reports": open_reports,
        "total_tokens": total_tokens,
        "total_voice_minutes": round(total_voice_min, 2),
        "estimated_cost_usd": round(total_cost, 4),
        "monthly_budget_usd": settings.MONTHLY_PROJECT_BUDGET_USD,
        "budget_used_percent": budget_pct,
        "budget_alert": budget_pct >= settings.COST_ALERT_THRESHOLD_PERCENT,
        "ai_provider_mode": settings.effective_ai_mode,
        "models": {
            "fast": settings.AI_MODEL_FAST,
            "quality": settings.AI_MODEL_QUALITY,
            "voice": settings.AI_MODEL_VOICE,
            "transcribe": settings.AI_MODEL_TRANSCRIBE,
            "live_transcribe": settings.AI_MODEL_LIVE_TRANSCRIBE,
            "moderation": settings.AI_MODEL_MODERATION,
        },
        "limits": {
            "daily_tokens_per_student": settings.DAILY_TOKEN_LIMIT_PER_STUDENT,
            "monthly_tokens_per_student": settings.MONTHLY_TOKEN_LIMIT_PER_STUDENT,
            "monthly_voice_minutes_per_student": settings.MONTHLY_VOICE_MINUTES_PER_STUDENT,
        },
    }


@router.get("/users")
async def list_users(
    current_user: User = Depends(require_roles(UserRole.ADMIN)),
    db: AsyncSession = Depends(get_db),
):
    res = await db.execute(select(User).order_by(User.id))
    return [
        {
            "id": u.id,
            "email": u.email,
            "full_name": u.full_name,
            "role": u.role.value,
            "cefr_level": u.cefr_level.value if u.cefr_level else None,
            "two_factor_enabled": u.two_factor_enabled,
            "is_active": u.is_active,
        }
        for u in res.scalars().all()
    ]


@router.patch("/users/{user_id}/role")
async def update_user_role(
    user_id: int,
    payload: RoleUpdateRequest,
    current_user: User = Depends(require_roles(UserRole.ADMIN)),
    db: AsyncSession = Depends(get_db),
):
    res = await db.execute(select(User).where(User.id == user_id))
    user = res.scalar_one_or_none()
    if user is None:
        raise HTTPException(status_code=404, detail="User not found")
    user.role = payload.role
    db.add(
        AuditLog(
            actor_id=current_user.id,
            action="admin.role_updated",
            target=f"user:{user.id}",
            details_json={"new_role": payload.role.value},
        )
    )
    return {"id": user.id, "role": user.role.value}


@router.get("/audit-logs")
async def audit_logs(
    current_user: User = Depends(require_roles(UserRole.ADMIN)),
    db: AsyncSession = Depends(get_db),
):
    res = await db.execute(select(AuditLog).order_by(AuditLog.id.desc()).limit(50))
    return [
        {
            "id": a.id,
            "actor_id": a.actor_id,
            "action": a.action,
            "target": a.target,
            "details": a.details_json,
            "created_at": a.created_at.isoformat(),
        }
        for a in res.scalars().all()
    ]
