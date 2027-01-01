"""Token, voice minute, and project budget enforcement (TZ section 9.2)."""

from datetime import datetime, timedelta, timezone

from fastapi import HTTPException, status
from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.config import get_settings
from app.db.models import AIUsage, User


async def check_and_assert_text_quota(db: AsyncSession, user: User) -> None:
    settings = get_settings()
    now = datetime.now(timezone.utc)
    day_start = now - timedelta(days=1)
    month_start = now - timedelta(days=30)

    daily_tokens_q = await db.execute(
        select(func.coalesce(func.sum(AIUsage.input_tokens + AIUsage.output_tokens), 0)).where(
            AIUsage.user_id == user.id,
            AIUsage.created_at >= day_start,
        )
    )
    daily_tokens = int(daily_tokens_q.scalar_one() or 0)
    if daily_tokens >= settings.DAILY_TOKEN_LIMIT_PER_STUDENT:
        raise HTTPException(
            status_code=status.HTTP_429_TOO_MANY_REQUESTS,
            detail="Daily AI token quota reached. Please continue tomorrow or ask your teacher.",
        )

    monthly_tokens_q = await db.execute(
        select(func.coalesce(func.sum(AIUsage.input_tokens + AIUsage.output_tokens), 0)).where(
            AIUsage.user_id == user.id,
            AIUsage.created_at >= month_start,
        )
    )
    monthly_tokens = int(monthly_tokens_q.scalar_one() or 0)
    if monthly_tokens >= settings.MONTHLY_TOKEN_LIMIT_PER_STUDENT:
        raise HTTPException(
            status_code=status.HTTP_429_TOO_MANY_REQUESTS,
            detail="Monthly AI token quota reached.",
        )

    # Project-level budget ceiling
    project_cost_q = await db.execute(
        select(func.coalesce(func.sum(AIUsage.estimated_cost_usd), 0.0)).where(
            AIUsage.created_at >= month_start
        )
    )
    project_cost = float(project_cost_q.scalar_one() or 0.0)
    if project_cost >= settings.MONTHLY_PROJECT_BUDGET_USD:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Monthly project AI budget ceiling reached. Contact administrator.",
        )


async def check_and_assert_voice_quota(db: AsyncSession, user: User) -> float:
    """Return remaining voice minutes or raise 429."""
    settings = get_settings()
    month_start = datetime.now(timezone.utc) - timedelta(days=30)

    used_q = await db.execute(
        select(func.coalesce(func.sum(AIUsage.voice_minutes), 0.0)).where(
            AIUsage.user_id == user.id,
            AIUsage.created_at >= month_start,
        )
    )
    used = float(used_q.scalar_one() or 0.0)
    remaining = settings.MONTHLY_VOICE_MINUTES_PER_STUDENT - used
    if remaining <= 0:
        raise HTTPException(
            status_code=status.HTTP_429_TOO_MANY_REQUESTS,
            detail="Monthly voice practice limit (60 min) reached. Text mode remains available.",
        )
    return remaining


async def log_ai_usage(
    db: AsyncSession,
    *,
    user_id: int,
    feature: str,
    model: str,
    provider_mode: str,
    input_tokens: int = 0,
    output_tokens: int = 0,
    voice_minutes: float = 0.0,
    latency_ms: int = 0,
    estimated_cost_usd: float | None = None,
) -> AIUsage:
    settings = get_settings()
    if estimated_cost_usd is None:
        estimated_cost_usd = settings.estimate_text_cost_usd(
            model, input_tokens, output_tokens
        ) + (voice_minutes * settings.PRICE_VOICE_PER_MINUTE_USD)

    usage = AIUsage(
        user_id=user_id,
        feature=feature,
        model=model,
        provider_mode=provider_mode,
        input_tokens=input_tokens,
        output_tokens=output_tokens,
        voice_minutes=voice_minutes,
        estimated_cost_usd=round(estimated_cost_usd, 6),
        latency_ms=latency_ms,
    )
    db.add(usage)
    await db.flush()
    return usage
