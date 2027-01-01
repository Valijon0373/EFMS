from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.security import require_roles
from app.db.models import (
    Assignment,
    AuditLog,
    StudyGroup,
    User,
    UserRole,
    VPSession,
    WritingSubmission,
)
from app.db.session import get_db
from app.schemas.api import AssignmentCreateRequest, TeacherReviewRequest

router = APIRouter(prefix="/teacher", tags=["Teacher Cabinet (F-10)"])


@router.get("/groups")
async def list_groups(
    current_user: User = Depends(require_roles(UserRole.TEACHER, UserRole.ADMIN)),
    db: AsyncSession = Depends(get_db),
):
    g_res = await db.execute(select(StudyGroup).order_by(StudyGroup.id))
    a_res = await db.execute(select(Assignment).order_by(Assignment.id.desc()))
    groups = g_res.scalars().all()
    assignments = a_res.scalars().all()
    return {
        "groups": [
            {"id": g.id, "name": g.name, "target_cefr": g.target_cefr.value}
            for g in groups
        ],
        "assignments": [
            {
                "id": a.id,
                "group_id": a.group_id,
                "title": a.title,
                "task_type": a.task_type,
                "due_date": a.due_date,
                "instructions": a.instructions,
            }
            for a in assignments
        ],
    }


@router.post("/assignments")
async def create_assignment(
    payload: AssignmentCreateRequest,
    current_user: User = Depends(require_roles(UserRole.TEACHER, UserRole.ADMIN)),
    db: AsyncSession = Depends(get_db),
):
    item = Assignment(
        group_id=payload.group_id,
        teacher_id=current_user.id,
        title=payload.title,
        task_type=payload.task_type,
        due_date=payload.due_date,
        instructions=payload.instructions,
    )
    db.add(item)
    await db.flush()
    return {"id": item.id, "title": item.title}


@router.get("/submissions")
async def list_pending_submissions(
    current_user: User = Depends(require_roles(UserRole.TEACHER, UserRole.ADMIN)),
    db: AsyncSession = Depends(get_db),
):
    w_res = await db.execute(
        select(WritingSubmission).order_by(WritingSubmission.id.desc()).limit(30)
    )
    vp_res = await db.execute(
        select(VPSession)
        .where(VPSession.status == "evaluated")
        .order_by(VPSession.id.desc())
        .limit(30)
    )
    u_res = await db.execute(select(User))
    users = {u.id: u.full_name for u in u_res.scalars().all()}

    items = []
    for w in w_res.scalars().all():
        items.append(
            {
                "id": w.id,
                "submission_type": "writing",
                "student_name": users.get(w.user_id, f"User #{w.user_id}"),
                "title": w.title,
                "category": w.doc_type.upper(),
                "ai_score": w.ai_score,
                "teacher_score": w.teacher_score,
                "teacher_comment": w.teacher_comment,
                "grade_status": w.grade_status.value,
                "excerpt": w.body_text[:280],
            }
        )
    for v in vp_res.scalars().all():
        overall = (v.evaluation_json or {}).get("overall_score", 0)
        items.append(
            {
                "id": v.id,
                "submission_type": "vp",
                "student_name": users.get(v.user_id, f"User #{v.user_id}"),
                "title": f"Virtual Patient Session #{v.id}",
                "category": v.mode.upper(),
                "ai_score": overall,
                "teacher_score": v.teacher_score,
                "teacher_comment": v.teacher_comment,
                "grade_status": v.grade_status.value,
                "excerpt": "Rubric-evaluated patient consultation.",
            }
        )
    return items


@router.post("/submissions/{submission_id}/review")
async def review_submission(
    submission_id: int,
    payload: TeacherReviewRequest,
    current_user: User = Depends(require_roles(UserRole.TEACHER, UserRole.ADMIN)),
    db: AsyncSession = Depends(get_db),
):
    if payload.submission_type == "writing":
        res = await db.execute(
            select(WritingSubmission).where(WritingSubmission.id == submission_id)
        )
        obj = res.scalar_one_or_none()
        if obj is None:
            raise HTTPException(status_code=404, detail="Writing submission not found")
        obj.reviewed_by_id = current_user.id
    else:
        res = await db.execute(select(VPSession).where(VPSession.id == submission_id))
        obj = res.scalar_one_or_none()
        if obj is None:
            raise HTTPException(status_code=404, detail="Virtual patient session not found")

    obj.teacher_score = payload.teacher_score
    obj.teacher_comment = payload.teacher_comment
    obj.grade_status = payload.status
    db.add(
        AuditLog(
            actor_id=current_user.id,
            action="teacher.grade_reviewed",
            target=f"{payload.submission_type}:{submission_id}",
            details_json={"score": payload.teacher_score, "status": payload.status.value},
        )
    )
    return {
        "id": submission_id,
        "submission_type": payload.submission_type,
        "teacher_score": payload.teacher_score,
        "grade_status": payload.status.value,
    }
