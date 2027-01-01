from datetime import datetime
from typing import Any, Literal

from pydantic import BaseModel, ConfigDict, EmailStr, Field

from app.db.models import CEFRLevel, ContentStatus, GradeStatus, UserRole


class UserOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: int
    email: EmailStr
    full_name: str
    role: UserRole
    preferred_locale: str
    cefr_level: CEFRLevel | None
    is_active: bool
    two_factor_enabled: bool
    voice_consent_granted: bool


class RegisterRequest(BaseModel):
    email: EmailStr
    full_name: str = Field(min_length=2, max_length=120)
    password: str = Field(min_length=8, max_length=128)
    preferred_locale: Literal["uz", "ru", "en"] = "uz"


class LoginRequest(BaseModel):
    email: EmailStr
    password: str


class TokenResponse(BaseModel):
    access_token: str
    refresh_token: str
    token_type: str = "bearer"
    user: UserOut


class ForgotPasswordRequest(BaseModel):
    email: EmailStr


class DiagnosticSubmitRequest(BaseModel):
    answers: dict[str, int]


class LessonCreateRequest(BaseModel):
    module_id: int
    title_en: str = Field(min_length=3, max_length=255)
    title_uz: str = Field(min_length=3, max_length=255)
    title_ru: str = Field(min_length=3, max_length=255)
    cefr_level: CEFRLevel = CEFRLevel.B1
    objective: str
    reading_material: str
    audio_script: str = ""


class LessonStatusUpdate(BaseModel):
    status: ContentStatus
    reviewer_note: str = ""


class VocabReviewRequest(BaseModel):
    term_id: int
    quality: int = Field(ge=0, le=5)


class VocabCreateRequest(BaseModel):
    module_id: int
    term_en: str
    pronunciation: str = ""
    definition_en: str
    translation_uz: str
    translation_ru: str
    root_origin: str = ""
    example_sentence: str = ""
    cefr_level: CEFRLevel = CEFRLevel.B1


class TutorAskRequest(BaseModel):
    question: str = Field(min_length=2, max_length=1500)
    locale: Literal["uz", "ru", "en"] = "uz"


class VPCreateSessionRequest(BaseModel):
    scenario_id: int
    mode: Literal["text", "voice"] = "text"
    voice_consent: bool = False


class VPMessageRequest(BaseModel):
    content: str = Field(min_length=1, max_length=1200)
    is_transcript: bool = False


class VoiceSessionRequest(BaseModel):
    scenario_id: int
    voice_consent: bool


class WritingEvaluateRequest(BaseModel):
    doc_type: Literal["soap", "epicrisis", "referral", "essay"]
    title: str = Field(min_length=3, max_length=200)
    body_text: str = Field(min_length=15, max_length=6000)


class TeacherReviewRequest(BaseModel):
    submission_type: Literal["writing", "vp"]
    teacher_score: float = Field(ge=0, le=100)
    teacher_comment: str = ""
    status: GradeStatus = GradeStatus.TEACHER_APPROVED


class AssignmentCreateRequest(BaseModel):
    group_id: int
    title: str = Field(min_length=3, max_length=200)
    task_type: Literal["lesson", "vp", "writing", "vocab"]
    due_date: str = ""
    instructions: str = ""


class AIReportCreateRequest(BaseModel):
    feature: Literal["tutor", "vp", "writing", "other"]
    reference_id: str = ""
    ai_output_excerpt: str = Field(min_length=3, max_length=2000)
    reason: Literal["clinical_error", "language_error", "unsafe", "other"]
    comment: str = ""


class AIReportUpdateRequest(BaseModel):
    status: Literal["open", "reviewed", "resolved"]
    resolution_note: str = ""


class RoleUpdateRequest(BaseModel):
    role: UserRole


class GenericMessageResponse(BaseModel):
    message: str
    meta: dict[str, Any] = {}
