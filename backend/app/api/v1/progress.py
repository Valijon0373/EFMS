from fastapi import APIRouter, Depends
from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.security import get_current_user
from app.db.models import (
    AIUsage,
    DiagnosticAttempt,
    User,
    VocabReview,
    VPSession,
    WritingSubmission,
)
from app.db.session import get_db

router = APIRouter(prefix="/progress", tags=["Progress & Analytics (F-11)"])


@router.get("/summary")
async def progress_summary(
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    vocab_count = int(
        (
            await db.execute(
                select(func.count(VocabReview.id)).where(VocabReview.user_id == current_user.id)
            )
        ).scalar_one()
        or 0
    )
    vp_count = int(
        (
            await db.execute(
                select(func.count(VPSession.id)).where(VPSession.user_id == current_user.id)
            )
        ).scalar_one()
        or 0
    )
    writing_count = int(
        (
            await db.execute(
                select(func.count(WritingSubmission.id)).where(
                    WritingSubmission.user_id == current_user.id
                )
            )
        ).scalar_one()
        or 0
    )
    avg_writing = float(
        (
            await db.execute(
                select(func.coalesce(func.avg(WritingSubmission.ai_score), 0.0)).where(
                    WritingSubmission.user_id == current_user.id
                )
            )
        ).scalar_one()
        or 0.0
    )
    tokens_used = int(
        (
            await db.execute(
                select(func.coalesce(func.sum(AIUsage.input_tokens + AIUsage.output_tokens), 0)).where(
                    AIUsage.user_id == current_user.id
                )
            )
        ).scalar_one()
        or 0
    )
    voice_min = float(
        (
            await db.execute(
                select(func.coalesce(func.sum(AIUsage.voice_minutes), 0.0)).where(
                    AIUsage.user_id == current_user.id
                )
            )
        ).scalar_one()
        or 0.0
    )
    diag_res = await db.execute(
        select(DiagnosticAttempt)
        .where(DiagnosticAttempt.user_id == current_user.id)
        .order_by(DiagnosticAttempt.id.desc())
        .limit(1)
    )
    latest_diag = diag_res.scalar_one_or_none()

    skills = {
        "reading": 76 if current_user.cefr_level else 60,
        "listening": 68,
        "speaking": min(95, 58 + vp_count * 7),
        "writing": round(avg_writing, 1) if avg_writing > 0 else 62,
        "terminology": min(96, 55 + vocab_count * 5),
    }
    weakest = sorted(skills.items(), key=lambda kv: kv[1])[:2]
    recommendations = [
        f"Practice {name} — current estimate {score}%." for name, score in weakest
    ]

    return {
        "cefr_level": current_user.cefr_level.value if current_user.cefr_level else "Unplaced",
        "vocab_reviewed": vocab_count,
        "vp_sessions": vp_count,
        "writing_submissions": writing_count,
        "tokens_used": tokens_used,
        "voice_minutes_used": round(voice_min, 1),
        "skills": skills,
        "weak_topics_recommendations": recommendations,
        "latest_diagnostic_score": latest_diag.score_percent if latest_diag else None,
    }
