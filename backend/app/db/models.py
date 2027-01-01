import enum
from datetime import datetime, timezone

from sqlalchemy import (
    JSON,
    Boolean,
    DateTime,
    Enum,
    Float,
    ForeignKey,
    Integer,
    String,
    Text,
    UniqueConstraint,
)
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.db.session import Base


def utcnow() -> datetime:
    return datetime.now(timezone.utc)


class UserRole(str, enum.Enum):
    STUDENT = "student"
    TEACHER = "teacher"
    EDITOR = "editor"
    MEDICAL_EXPERT = "medical_expert"
    ADMIN = "admin"


class ContentStatus(str, enum.Enum):
    DRAFT = "draft"
    IN_REVIEW = "in_review"
    APPROVED = "approved"
    PUBLISHED = "published"
    REJECTED = "rejected"


class CEFRLevel(str, enum.Enum):
    A2 = "A2"
    B1 = "B1"
    B2 = "B2"
    C1 = "C1"


class GradeStatus(str, enum.Enum):
    AI_PROVISIONAL = "ai_provisional"
    TEACHER_APPROVED = "teacher_approved"
    REVISION_REQUESTED = "revision_requested"


class User(Base):
    __tablename__ = "users"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    email: Mapped[str] = mapped_column(String(255), unique=True, index=True, nullable=False)
    full_name: Mapped[str] = mapped_column(String(255), nullable=False)
    hashed_password: Mapped[str] = mapped_column(String(255), nullable=False)
    role: Mapped[UserRole] = mapped_column(Enum(UserRole), default=UserRole.STUDENT, nullable=False)
    preferred_locale: Mapped[str] = mapped_column(String(5), default="uz", nullable=False)
    cefr_level: Mapped[CEFRLevel | None] = mapped_column(Enum(CEFRLevel), nullable=True)
    is_active: Mapped[bool] = mapped_column(Boolean, default=True, nullable=False)
    two_factor_enabled: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)
    voice_consent_granted: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)
    voice_consent_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow)


class StudyGroup(Base):
    __tablename__ = "groups"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    name: Mapped[str] = mapped_column(String(120), unique=True, nullable=False)
    teacher_id: Mapped[int] = mapped_column(ForeignKey("users.id"), nullable=False)
    target_cefr: Mapped[CEFRLevel] = mapped_column(Enum(CEFRLevel), default=CEFRLevel.B1)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow)


class GroupMember(Base):
    __tablename__ = "group_members"
    __table_args__ = (UniqueConstraint("group_id", "student_id", name="uq_group_student"),)

    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    group_id: Mapped[int] = mapped_column(ForeignKey("groups.id"), nullable=False)
    student_id: Mapped[int] = mapped_column(ForeignKey("users.id"), nullable=False)


class Module(Base):
    __tablename__ = "modules"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    order_index: Mapped[int] = mapped_column(Integer, nullable=False, unique=True)
    slug: Mapped[str] = mapped_column(String(80), unique=True, nullable=False)
    title_uz: Mapped[str] = mapped_column(String(200), nullable=False)
    title_ru: Mapped[str] = mapped_column(String(200), nullable=False)
    title_en: Mapped[str] = mapped_column(String(200), nullable=False)
    description_uz: Mapped[str] = mapped_column(Text, default="")
    description_ru: Mapped[str] = mapped_column(Text, default="")
    description_en: Mapped[str] = mapped_column(Text, default="")
    lessons: Mapped[list["Lesson"]] = relationship(back_populates="module", cascade="all, delete-orphan")


class Lesson(Base):
    __tablename__ = "lessons"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    module_id: Mapped[int] = mapped_column(ForeignKey("modules.id"), nullable=False)
    title_en: Mapped[str] = mapped_column(String(255), nullable=False)
    title_uz: Mapped[str] = mapped_column(String(255), nullable=False)
    title_ru: Mapped[str] = mapped_column(String(255), nullable=False)
    cefr_level: Mapped[CEFRLevel] = mapped_column(Enum(CEFRLevel), default=CEFRLevel.B1)
    objective: Mapped[str] = mapped_column(Text, nullable=False)
    reading_material: Mapped[str] = mapped_column(Text, nullable=False)
    audio_script: Mapped[str] = mapped_column(Text, default="")
    exercises_json: Mapped[list] = mapped_column(JSON, default=list)
    quiz_json: Mapped[list] = mapped_column(JSON, default=list)
    status: Mapped[ContentStatus] = mapped_column(Enum(ContentStatus), default=ContentStatus.DRAFT)
    reviewer_note: Mapped[str] = mapped_column(Text, default="")
    created_by_id: Mapped[int | None] = mapped_column(ForeignKey("users.id"), nullable=True)
    approved_by_id: Mapped[int | None] = mapped_column(ForeignKey("users.id"), nullable=True)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow)
    module: Mapped[Module] = relationship(back_populates="lessons")


class VocabTerm(Base):
    __tablename__ = "vocab_terms"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    module_id: Mapped[int] = mapped_column(ForeignKey("modules.id"), nullable=False)
    term_en: Mapped[str] = mapped_column(String(120), unique=True, nullable=False)
    pronunciation: Mapped[str] = mapped_column(String(120), default="")
    definition_en: Mapped[str] = mapped_column(Text, nullable=False)
    translation_uz: Mapped[str] = mapped_column(String(255), nullable=False)
    translation_ru: Mapped[str] = mapped_column(String(255), nullable=False)
    root_origin: Mapped[str] = mapped_column(String(120), default="")
    example_sentence: Mapped[str] = mapped_column(Text, default="")
    cefr_level: Mapped[CEFRLevel] = mapped_column(Enum(CEFRLevel), default=CEFRLevel.B1)
    status: Mapped[ContentStatus] = mapped_column(Enum(ContentStatus), default=ContentStatus.PUBLISHED)


class VocabReview(Base):
    __tablename__ = "vocab_reviews"
    __table_args__ = (UniqueConstraint("user_id", "term_id", name="uq_user_term"),)

    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    user_id: Mapped[int] = mapped_column(ForeignKey("users.id"), nullable=False)
    term_id: Mapped[int] = mapped_column(ForeignKey("vocab_terms.id"), nullable=False)
    repetitions: Mapped[int] = mapped_column(Integer, default=0)
    interval_days: Mapped[int] = mapped_column(Integer, default=1)
    ease_factor: Mapped[float] = mapped_column(Float, default=2.5)
    due_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow)
    last_quality: Mapped[int] = mapped_column(Integer, default=0)
    updated_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow, onupdate=utcnow)


class KnowledgeChunk(Base):
    __tablename__ = "knowledge_chunks"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    module_id: Mapped[int | None] = mapped_column(ForeignKey("modules.id"), nullable=True)
    source_title: Mapped[str] = mapped_column(String(255), nullable=False)
    source_ref: Mapped[str] = mapped_column(String(255), nullable=False)
    topic_tags: Mapped[str] = mapped_column(String(255), default="")
    content_en: Mapped[str] = mapped_column(Text, nullable=False)
    embedding_json: Mapped[list | None] = mapped_column(JSON, nullable=True)


class ClinicalScenario(Base):
    __tablename__ = "clinical_scenarios"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    module_id: Mapped[int] = mapped_column(ForeignKey("modules.id"), nullable=False)
    title: Mapped[str] = mapped_column(String(255), nullable=False)
    cefr_level: Mapped[CEFRLevel] = mapped_column(Enum(CEFRLevel), default=CEFRLevel.B1)
    patient_persona: Mapped[str] = mapped_column(Text, nullable=False)
    chief_complaint: Mapped[str] = mapped_column(String(255), nullable=False)
    approved_facts_json: Mapped[dict] = mapped_column(JSON, nullable=False)
    expected_questions_json: Mapped[list] = mapped_column(JSON, default=list)
    status: Mapped[ContentStatus] = mapped_column(Enum(ContentStatus), default=ContentStatus.DRAFT)
    approved_by_id: Mapped[int | None] = mapped_column(ForeignKey("users.id"), nullable=True)


class VPSession(Base):
    __tablename__ = "vp_sessions"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    user_id: Mapped[int] = mapped_column(ForeignKey("users.id"), nullable=False)
    scenario_id: Mapped[int] = mapped_column(ForeignKey("clinical_scenarios.id"), nullable=False)
    mode: Mapped[str] = mapped_column(String(16), default="text")  # text | voice
    status: Mapped[str] = mapped_column(String(24), default="active")  # active | evaluated
    voice_consent: Mapped[bool] = mapped_column(Boolean, default=False)
    duration_minutes: Mapped[float] = mapped_column(Float, default=0.0)
    evaluation_json: Mapped[dict | None] = mapped_column(JSON, nullable=True)
    grade_status: Mapped[GradeStatus] = mapped_column(
        Enum(GradeStatus), default=GradeStatus.AI_PROVISIONAL
    )
    teacher_score: Mapped[float | None] = mapped_column(Float, nullable=True)
    teacher_comment: Mapped[str] = mapped_column(Text, default="")
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow)
    messages: Mapped[list["VPMessage"]] = relationship(
        back_populates="session", cascade="all, delete-orphan", order_by="VPMessage.id"
    )


class VPMessage(Base):
    __tablename__ = "vp_messages"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    session_id: Mapped[int] = mapped_column(ForeignKey("vp_sessions.id"), nullable=False)
    sender: Mapped[str] = mapped_column(String(16), nullable=False)  # student | patient | system
    content: Mapped[str] = mapped_column(Text, nullable=False)
    is_transcript: Mapped[bool] = mapped_column(Boolean, default=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow)
    session: Mapped[VPSession] = relationship(back_populates="messages")


class WritingSubmission(Base):
    __tablename__ = "writing_submissions"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    user_id: Mapped[int] = mapped_column(ForeignKey("users.id"), nullable=False)
    doc_type: Mapped[str] = mapped_column(String(32), nullable=False)  # soap | epicrisis | referral | essay
    title: Mapped[str] = mapped_column(String(255), nullable=False)
    body_text: Mapped[str] = mapped_column(Text, nullable=False)
    ai_score: Mapped[float] = mapped_column(Float, default=0.0)
    ai_feedback_json: Mapped[dict] = mapped_column(JSON, default=dict)
    grade_status: Mapped[GradeStatus] = mapped_column(
        Enum(GradeStatus), default=GradeStatus.AI_PROVISIONAL
    )
    teacher_score: Mapped[float | None] = mapped_column(Float, nullable=True)
    teacher_comment: Mapped[str] = mapped_column(Text, default="")
    reviewed_by_id: Mapped[int | None] = mapped_column(ForeignKey("users.id"), nullable=True)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow)


class Assignment(Base):
    __tablename__ = "assignments"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    group_id: Mapped[int] = mapped_column(ForeignKey("groups.id"), nullable=False)
    teacher_id: Mapped[int] = mapped_column(ForeignKey("users.id"), nullable=False)
    title: Mapped[str] = mapped_column(String(255), nullable=False)
    task_type: Mapped[str] = mapped_column(String(32), nullable=False)  # lesson | vp | writing | vocab
    due_date: Mapped[str] = mapped_column(String(32), default="")
    instructions: Mapped[str] = mapped_column(Text, default="")
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow)


class DiagnosticAttempt(Base):
    __tablename__ = "diagnostic_attempts"

    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    user_id: Mapped[int] = mapped_column(ForeignKey("users.id"), nullable=False)
    score_percent: Mapped[float] = mapped_column(Float, nullable=False)
    assigned_cefr: Mapped[CEFRLevel] = mapped_column(Enum(CEFRLevel), nullable=False)
    skill_breakdown_json: Mapped[dict] = mapped_column(JSON, default=dict)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow)


class AIReport(Base):
    """F-12: Student/teacher reports on incorrect or unsafe AI outputs."""

    __tablename__ = "ai_reports"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    reporter_id: Mapped[int] = mapped_column(ForeignKey("users.id"), nullable=False)
    feature: Mapped[str] = mapped_column(String(64), nullable=False)  # tutor | vp | writing
    reference_id: Mapped[str] = mapped_column(String(64), default="")
    ai_output_excerpt: Mapped[str] = mapped_column(Text, nullable=False)
    reason: Mapped[str] = mapped_column(String(64), nullable=False)  # clinical_error | language_error | unsafe | other
    comment: Mapped[str] = mapped_column(Text, default="")
    status: Mapped[str] = mapped_column(String(24), default="open")  # open | reviewed | resolved
    resolution_note: Mapped[str] = mapped_column(Text, default="")
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow)


class AIUsage(Base):
    __tablename__ = "ai_usage"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    user_id: Mapped[int] = mapped_column(ForeignKey("users.id"), nullable=False)
    feature: Mapped[str] = mapped_column(String(64), nullable=False)
    model: Mapped[str] = mapped_column(String(80), nullable=False)
    provider_mode: Mapped[str] = mapped_column(String(16), default="mock")
    input_tokens: Mapped[int] = mapped_column(Integer, default=0)
    output_tokens: Mapped[int] = mapped_column(Integer, default=0)
    voice_minutes: Mapped[float] = mapped_column(Float, default=0.0)
    estimated_cost_usd: Mapped[float] = mapped_column(Float, default=0.0)
    latency_ms: Mapped[int] = mapped_column(Integer, default=0)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow)


class AuditLog(Base):
    __tablename__ = "audit_logs"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    actor_id: Mapped[int | None] = mapped_column(ForeignKey("users.id"), nullable=True)
    action: Mapped[str] = mapped_column(String(120), nullable=False)
    target: Mapped[str] = mapped_column(String(120), default="")
    details_json: Mapped[dict] = mapped_column(JSON, default=dict)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow)
