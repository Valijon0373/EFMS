from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.security import get_current_user, require_roles
from app.db.models import AuditLog, ContentStatus, Lesson, Module, User, UserRole
from app.db.session import get_db
from app.schemas.api import LessonCreateRequest, LessonStatusUpdate

router = APIRouter(prefix="/cms", tags=["Curriculum & CMS (F-03)"])


@router.get("/modules")
async def list_modules(
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    mods_res = await db.execute(select(Module).order_by(Module.order_index))
    modules = mods_res.scalars().all()
    lessons_res = await db.execute(select(Lesson).order_by(Lesson.id))
    all_lessons = lessons_res.scalars().all()

    is_student = current_user.role == UserRole.STUDENT
    out = []
    for m in modules:
        mod_lessons = [
            {
                "id": l.id,
                "module_id": l.module_id,
                "title_en": l.title_en,
                "title_uz": l.title_uz,
                "title_ru": l.title_ru,
                "cefr_level": l.cefr_level.value,
                "status": l.status.value,
                "objective": l.objective,
                "reading_material": l.reading_material,
                "audio_script": l.audio_script,
                "reviewer_note": l.reviewer_note,
                "quiz_count": len(l.quiz_json or []),
            }
            for l in all_lessons
            if l.module_id == m.id and (not is_student or l.status == ContentStatus.PUBLISHED)
        ]
        out.append(
            {
                "id": m.id,
                "order_index": m.order_index,
                "slug": m.slug,
                "title_uz": m.title_uz,
                "title_ru": m.title_ru,
                "title_en": m.title_en,
                "description_uz": m.description_uz,
                "description_ru": m.description_ru,
                "description_en": m.description_en,
                "lessons": mod_lessons,
            }
        )
    return out


@router.post("/lessons")
async def create_lesson(
    payload: LessonCreateRequest,
    current_user: User = Depends(
        require_roles(UserRole.EDITOR, UserRole.TEACHER, UserRole.ADMIN)
    ),
    db: AsyncSession = Depends(get_db),
):
    lesson = Lesson(
        module_id=payload.module_id,
        title_en=payload.title_en,
        title_uz=payload.title_uz,
        title_ru=payload.title_ru,
        cefr_level=payload.cefr_level,
        objective=payload.objective,
        reading_material=payload.reading_material,
        audio_script=payload.audio_script,
        status=ContentStatus.DRAFT,
        created_by_id=current_user.id,
    )
    db.add(lesson)
    await db.flush()
    db.add(
        AuditLog(
            actor_id=current_user.id,
            action="cms.lesson_created",
            target=f"lesson:{lesson.id}",
        )
    )
    return {"id": lesson.id, "status": lesson.status.value}


@router.patch("/lessons/{lesson_id}/status")
async def update_lesson_status(
    lesson_id: int,
    payload: LessonStatusUpdate,
    current_user: User = Depends(
        require_roles(UserRole.EDITOR, UserRole.MEDICAL_EXPERT, UserRole.ADMIN)
    ),
    db: AsyncSession = Depends(get_db),
):
    res = await db.execute(select(Lesson).where(Lesson.id == lesson_id))
    lesson = res.scalar_one_or_none()
    if lesson is None:
        raise HTTPException(status_code=404, detail="Lesson not found")

    # Enforce medical expert sign-off before publishing (TZ Section 5.3)
    if payload.status in (ContentStatus.APPROVED, ContentStatus.PUBLISHED):
        if current_user.role not in (UserRole.MEDICAL_EXPERT, UserRole.ADMIN):
            raise HTTPException(
                status_code=403,
                detail="Only a medical expert or admin can approve/publish clinical content.",
            )
        lesson.approved_by_id = current_user.id

    lesson.status = payload.status
    lesson.reviewer_note = payload.reviewer_note
    db.add(
        AuditLog(
            actor_id=current_user.id,
            action="cms.lesson_status_changed",
            target=f"lesson:{lesson.id}",
            details_json={"status": payload.status.value},
        )
    )
    return {"id": lesson.id, "status": lesson.status.value, "reviewer_note": lesson.reviewer_note}
