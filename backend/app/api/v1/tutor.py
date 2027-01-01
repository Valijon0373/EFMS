from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.limiter import check_and_assert_text_quota, log_ai_usage
from app.core.security import get_current_user
from app.db.models import KnowledgeChunk, User
from app.db.session import get_db
from app.schemas.api import TutorAskRequest
from app.services.ai_gateway import AIGateway

router = APIRouter(prefix="/tutor", tags=["AI Tutor (F-05)"])


def _rank_chunks(question: str, chunks: list[KnowledgeChunk]) -> list[dict[str, str]]:
    words = {w.strip(".,?!").lower() for w in question.split() if len(w) >= 3}
    scored: list[tuple[int, KnowledgeChunk]] = []
    for c in chunks:
        haystack = f"{c.topic_tags} {c.source_title} {c.content_en}".lower()
        score = sum(1 for w in words if w in haystack)
        scored.append((score, c))
    scored.sort(key=lambda item: item[0], reverse=True)
    top = [item[1] for item in scored[:3]]
    return [
        {
            "source_title": c.source_title,
            "source_ref": c.source_ref,
            "content_en": c.content_en,
        }
        for c in top
    ]


@router.post("/ask")
async def ask_tutor(
    payload: TutorAskRequest,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    await check_and_assert_text_quota(db, current_user)
    gateway = AIGateway()

    if not await gateway.moderate(payload.question):
        raise HTTPException(status_code=400, detail="Input flagged by content safety policy.")

    chunk_res = await db.execute(select(KnowledgeChunk))
    rag_chunks = _rank_chunks(payload.question, list(chunk_res.scalars().all()))

    result = await gateway.tutor_answer(
        question=payload.question,
        locale=payload.locale,
        user_name=current_user.full_name,
        rag_chunks=rag_chunks,
    )

    await log_ai_usage(
        db,
        user_id=current_user.id,
        feature="tutor",
        model=result["model"],
        provider_mode=result["provider_mode"],
        input_tokens=result["input_tokens"],
        output_tokens=result["output_tokens"],
        latency_ms=result["latency_ms"],
    )
    return result
