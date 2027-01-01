from datetime import datetime, timezone

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.security import get_current_user, require_roles
from app.db.models import ContentStatus, User, UserRole, VocabReview, VocabTerm
from app.db.session import get_db
from app.schemas.api import VocabCreateRequest, VocabReviewRequest
from app.services.sm2 import compute_sm2

router = APIRouter(prefix="/vocab", tags=["Medical Vocabulary & SM-2 (F-04)"])


@router.get("/terms")
async def list_terms(
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    terms_res = await db.execute(select(VocabTerm).order_by(VocabTerm.id))
    terms = terms_res.scalars().all()
    rev_res = await db.execute(
        select(VocabReview).where(VocabReview.user_id == current_user.id)
    )
    reviews = {r.term_id: r for r in rev_res.scalars().all()}
    now = datetime.now(timezone.utc)

    out = []
    for t in terms:
        r = reviews.get(t.id)
        due_at = r.due_at if r else None
        is_due = True if due_at is None else due_at.replace(tzinfo=timezone.utc) <= now
        out.append(
            {
                "id": t.id,
                "module_id": t.module_id,
                "term_en": t.term_en,
                "pronunciation": t.pronunciation,
                "definition_en": t.definition_en,
                "translation_uz": t.translation_uz,
                "translation_ru": t.translation_ru,
                "root_origin": t.root_origin,
                "example_sentence": t.example_sentence,
                "cefr_level": t.cefr_level.value,
                "repetitions": r.repetitions if r else 0,
                "interval_days": r.interval_days if r else 0,
                "ease_factor": r.ease_factor if r else 2.5,
                "is_due": is_due,
                "due_at": due_at.isoformat() if due_at else None,
            }
        )
    return out


@router.post("/review")
async def submit_review(
    payload: VocabReviewRequest,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    term_res = await db.execute(select(VocabTerm).where(VocabTerm.id == payload.term_id))
    if term_res.scalar_one_or_none() is None:
        raise HTTPException(status_code=404, detail="Vocabulary term not found")

    rev_res = await db.execute(
        select(VocabReview).where(
            VocabReview.user_id == current_user.id,
            VocabReview.term_id == payload.term_id,
        )
    )
    review = rev_res.scalar_one_or_none()
    if review is None:
        review = VocabReview(
            user_id=current_user.id,
            term_id=payload.term_id,
            repetitions=0,
            interval_days=1,
            ease_factor=2.5,
        )
        db.add(review)

    reps, interval, ef, due_at = compute_sm2(
        quality=payload.quality,
        repetitions=review.repetitions,
        interval_days=review.interval_days,
        ease_factor=review.ease_factor,
    )
    review.repetitions = reps
    review.interval_days = interval
    review.ease_factor = ef
    review.due_at = due_at
    review.last_quality = payload.quality
    await db.flush()

    return {
        "term_id": payload.term_id,
        "repetitions": reps,
        "interval_days": interval,
        "ease_factor": ef,
        "due_at": due_at.isoformat(),
    }


@router.post("/terms")
async def create_term(
    payload: VocabCreateRequest,
    current_user: User = Depends(
        require_roles(UserRole.EDITOR, UserRole.MEDICAL_EXPERT, UserRole.ADMIN)
    ),
    db: AsyncSession = Depends(get_db),
):
    status_val = (
        ContentStatus.PUBLISHED
        if current_user.role in (UserRole.MEDICAL_EXPERT, UserRole.ADMIN)
        else ContentStatus.IN_REVIEW
    )
    term = VocabTerm(
        module_id=payload.module_id,
        term_en=payload.term_en.strip(),
        pronunciation=payload.pronunciation,
        definition_en=payload.definition_en,
        translation_uz=payload.translation_uz,
        translation_ru=payload.translation_ru,
        root_origin=payload.root_origin,
        example_sentence=payload.example_sentence,
        cefr_level=payload.cefr_level,
        status=status_val,
    )
    db.add(term)
    await db.flush()
    return {"id": term.id, "status": term.status.value}
