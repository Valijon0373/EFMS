export type Locale = "uz" | "ru" | "en";

export type UserRole =
  | "student"
  | "teacher"
  | "editor"
  | "medical_expert"
  | "admin";

export type CEFRLevel = "A2" | "B1" | "B2" | "C1";

export type ContentStatus =
  | "draft"
  | "in_review"
  | "approved"
  | "published"
  | "rejected";

export type GradeStatus =
  | "ai_provisional"
  | "teacher_approved"
  | "revision_requested";

export interface User {
  id: number;
  email: string;
  full_name: string;
  role: UserRole;
  preferred_locale: Locale;
  cefr_level: CEFRLevel | null;
  is_active: boolean;
  two_factor_enabled: boolean;
  voice_consent_granted: boolean;
}

export interface LessonItem {
  id: number;
  module_id: number;
  title_en: string;
  title_uz: string;
  title_ru: string;
  cefr_level: CEFRLevel;
  status: ContentStatus;
  objective: string;
  reading_material: string;
  audio_script: string;
  reviewer_note: string;
  quiz_count: number;
}

export interface ModuleItem {
  id: number;
  order_index: number;
  slug: string;
  title_uz: string;
  title_ru: string;
  title_en: string;
  description_uz: string;
  description_ru: string;
  description_en: string;
  lessons: LessonItem[];
}

export interface VocabItem {
  id: number;
  module_id: number;
  term_en: string;
  pronunciation: string;
  definition_en: string;
  translation_uz: string;
  translation_ru: string;
  root_origin: string;
  example_sentence: string;
  cefr_level: CEFRLevel;
  repetitions: number;
  interval_days: number;
  ease_factor: number;
  is_due: boolean;
  due_at: string | null;
}

export interface ScenarioItem {
  id: number;
  module_id: number;
  title: string;
  cefr_level: CEFRLevel;
  patient_persona: string;
  chief_complaint: string;
  expected_questions: string[];
  status: ContentStatus;
}

export interface RubricCriterion {
  weight: number;
  score: number;
  feedback: string;
}

export interface VPEvaluation {
  overall_score: number;
  criteria: Record<string, RubricCriterion>;
  mistakes: string[];
  better_phrases: string[];
  provisional: boolean;
  model: string;
  provider_mode: string;
  prompt_version: string;
}

export interface WritingFeedback {
  overall_score: number;
  doc_type: string;
  word_count: number;
  criteria: {
    structure: number;
    clarity_and_terminology: number;
  };
  strengths: string[];
  improvements: string[];
  suggested_revision: string;
  provisional: boolean;
  pii_redacted: string[];
  model: string;
  provider_mode: string;
  prompt_version: string;
}

export interface ProgressSummary {
  cefr_level: string;
  vocab_reviewed: number;
  vp_sessions: number;
  writing_submissions: number;
  tokens_used: number;
  voice_minutes_used: number;
  skills: Record<string, number>;
  weak_topics_recommendations: string[];
  latest_diagnostic_score: number | null;
}

export interface TeacherSubmission {
  id: number;
  submission_type: "writing" | "vp";
  student_name: string;
  title: string;
  category: string;
  ai_score: number;
  teacher_score: number | null;
  teacher_comment: string;
  grade_status: GradeStatus;
  excerpt: string;
}
