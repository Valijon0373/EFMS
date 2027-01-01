from fastapi import APIRouter, Depends
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.security import get_current_user
from app.db.models import CEFRLevel, DiagnosticAttempt, User
from app.db.session import get_db
from app.schemas.api import DiagnosticSubmitRequest

router = APIRouter(prefix="/diagnostic", tags=["Diagnostic (F-02)"])

QUESTIONS = [
    {
        "id": "q1",
        "skill": "terminology",
        "prompt": "What does the prefix 'brady-' mean in 'bradycardia'?",
        "options": ["Fast", "Slow", "Irregular", "Painful"],
        "correct": 1,
    },
    {
        "id": "q2",
        "skill": "terminology",
        "prompt": "Which term refers to shortness of breath?",
        "options": ["Apnea", "Dyspnea", "Dysuria", "Anemia"],
        "correct": 1,
    },
    {
        "id": "q3",
        "skill": "communication",
        "prompt": "Which is the most patient-friendly way to explain 'hypertension'?",
        "options": [
            "Elevated systemic arterial pressure",
            "High blood pressure",
            "Idiopathic vascular resistance",
            "Hypertensive encephalopathy",
        ],
        "correct": 1,
    },
    {
        "id": "q4",
        "skill": "history",
        "prompt": "In SOCRATES, which letter asks whether the pain spreads elsewhere?",
        "options": ["O (Onset)", "C (Character)", "R (Radiation)", "S (Severity)"],
        "correct": 2,
    },
    {
        "id": "q5",
        "skill": "writing",
        "prompt": "In a SOAP note, vital signs and examination findings belong to:",
        "options": ["Subjective", "Objective", "Assessment", "Plan"],
        "correct": 1,
    },
    {
        "id": "q6",
        "skill": "communication",
        "prompt": "In SBAR handover, what does 'R' stand for?",
        "options": ["Result", "Review", "Recommendation", "Referral"],
        "correct": 2,
    },
    {
        "id": "q7",
        "skill": "scientific",
        "prompt": "Which section of a scientific abstract states the study objective and hypothesis?",
        "options": ["Background / Aim", "Results", "Conclusion", "References"],
        "correct": 0,
    },
    {
        "id": "q8",
        "skill": "writing",
        "prompt": "Choose the most precise clinical phrase for an epicrisis:",
        "options": [
            "The guy felt kinda better later",
            "The patient showed marked clinical improvement prior to discharge",
            "Everything looked okay maybe",
            "No more pain stuff happening",
        ],
        "correct": 1,
    },
]


@router.get("/questions")
async def get_questions():
    return [
        {k: v for k, v in q.items() if k != "correct"}
        for q in QUESTIONS
    ]


@router.post("/submit")
async def submit_diagnostic(
    payload: DiagnosticSubmitRequest,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    correct_count = 0
    skill_totals: dict[str, list[int]] = {}
    for q in QUESTIONS:
        chosen = payload.answers.get(q["id"])
        is_ok = 1 if chosen == q["correct"] else 0
        correct_count += is_ok
        skill_totals.setdefault(q["skill"], []).append(is_ok)

    score_pct = round((correct_count / len(QUESTIONS)) * 100, 1)
    if score_pct >= 88:
        level = CEFRLevel.C1
    elif score_pct >= 68:
        level = CEFRLevel.B2
    elif score_pct >= 45:
        level = CEFRLevel.B1
    else:
        level = CEFRLevel.A2

    breakdown = {
        skill: round((sum(vals) / len(vals)) * 100, 1)
        for skill, vals in skill_totals.items()
    }

    current_user.cefr_level = level
    attempt = DiagnosticAttempt(
        user_id=current_user.id,
        score_percent=score_pct,
        assigned_cefr=level,
        skill_breakdown_json=breakdown,
    )
    db.add(attempt)
    await db.flush()

    return {
        "score_percent": score_pct,
        "assigned_cefr": level.value,
        "correct_count": correct_count,
        "total_questions": len(QUESTIONS),
        "skill_breakdown": breakdown,
    }
