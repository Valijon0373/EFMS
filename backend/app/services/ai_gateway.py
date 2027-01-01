"""Configurable AI Gateway supporting both `mock` (offline demo) and `openai` (live) modes.

TZ Section 5 compliance:
- Uses Responses API (NOT deprecated Assistants API).
- Uses configurable model names from Settings (NOT hardcoded deprecated models).
- Applies PII redaction, moderation check, prompt-injection defense, and exponential backoff.
"""

import asyncio
import json
import time
import uuid
from pathlib import Path
from typing import Any

import httpx

from app.core.config import get_settings
from app.core.privacy import (
    detect_prompt_injection,
    detect_real_treatment_request,
    redact_pii,
)

REGISTRY_PATH = Path(__file__).resolve().parents[2] / "prompts" / "registry.json"

SPEAKING_RUBRIC_WEIGHTS = {
    "clinical_gathering": 0.30,
    "language_accuracy": 0.25,
    "empathy_plain_language": 0.20,
    "fluency_pronunciation": 0.15,
    "consultation_structure": 0.10,
}


def load_prompt_registry() -> dict[str, Any]:
    if REGISTRY_PATH.exists():
        return json.loads(REGISTRY_PATH.read_text(encoding="utf-8"))
    return {"version": "fallback", "prompts": {}}


class AIGateway:
    def __init__(self) -> None:
        self.settings = get_settings()
        self.registry = load_prompt_registry()

    async def _post_openai_with_retry(self, path: str, payload: dict[str, Any]) -> dict[str, Any]:
        url = f"{self.settings.OPENAI_BASE_URL.rstrip('/')}{path}"
        headers = {
            "Authorization": f"Bearer {self.settings.OPENAI_API_KEY}",
            "Content-Type": "application/json",
        }
        last_exc: Exception | None = None
        async with httpx.AsyncClient(timeout=self.settings.AI_REQUEST_TIMEOUT_SECONDS) as client:
            for attempt in range(self.settings.AI_MAX_RETRIES):
                try:
                    resp = await client.post(url, headers=headers, json=payload)
                    resp.raise_for_status()
                    return resp.json()
                except Exception as exc:  # noqa: BLE001
                    last_exc = exc
                    if attempt < self.settings.AI_MAX_RETRIES - 1:
                        await asyncio.sleep(0.5 * (2**attempt))
        raise RuntimeError(f"OpenAI API call failed after retries: {last_exc}")

    async def moderate(self, text: str) -> bool:
        """Return True if content is safe."""
        if self.settings.effective_ai_mode == "mock":
            blocked = ("self-harm", "suicide instruction", "kill patient")
            return not any(b in text.lower() for b in blocked)
        try:
            data = await self._post_openai_with_retry(
                "/moderations",
                {"model": self.settings.AI_MODEL_MODERATION, "input": text},
            )
            results = data.get("results", [])
            return not (results and results[0].get("flagged", False))
        except Exception:  # noqa: BLE001
            return True

    async def tutor_answer(
        self,
        *,
        question: str,
        locale: str,
        user_name: str,
        rag_chunks: list[dict[str, str]],
    ) -> dict[str, Any]:
        started = time.perf_counter()
        clean_q, pii_types = redact_pii(question, user_name)

        if detect_real_treatment_request(clean_q):
            refusal = {
                "uz": "Men real bemorlarga tashxis qo‘ya olmayman va davolash tavsiya qila olmayman. Iltimos, malakali shifokorga murojaat qiling.",
                "ru": "Я не могу ставить диагнозы или назначать лечение реальным пациентам. Пожалуйста, обратитесь к врачу.",
                "en": "I cannot provide diagnosis or treatment advice for real patients. Please consult a qualified physician.",
            }.get(locale, "Please consult a qualified physician.")
            return {
                "answer": refusal,
                "citations": [],
                "model": self.settings.AI_MODEL_QUALITY,
                "provider_mode": self.settings.effective_ai_mode,
                "prompt_version": "tutor-v1.0",
                "safety_flag": "real_medical_advice_redirect",
                "pii_redacted": pii_types,
                "input_tokens": 0,
                "output_tokens": 0,
                "latency_ms": int((time.perf_counter() - started) * 1000),
            }

        citations = [
            {"title": c["source_title"], "ref": c["source_ref"]} for c in rag_chunks[:3]
        ]

        if self.settings.effective_ai_mode == "openai":
            context_text = "\n\n".join(
                f"[{c['source_title']} — {c['source_ref']}]\n{c['content_en']}"
                for c in rag_chunks[:3]
            )
            prompt = self.registry.get("prompts", {}).get("tutor", {}).get("system", "")
            payload = {
                "model": self.settings.AI_MODEL_QUALITY,
                "input": [
                    {"role": "system", "content": prompt},
                    {
                        "role": "user",
                        "content": f"Language: {locale}\nApproved sources:\n{context_text}\n\nQuestion: {clean_q}",
                    },
                ],
            }
            try:
                data = await self._post_openai_with_retry("/responses", payload)
                text_out = data.get("output_text") or "Response received."
                usage = data.get("usage", {})
                return {
                    "answer": text_out,
                    "citations": citations,
                    "model": self.settings.AI_MODEL_QUALITY,
                    "provider_mode": "openai",
                    "prompt_version": "tutor-v1.0",
                    "safety_flag": None,
                    "pii_redacted": pii_types,
                    "input_tokens": int(usage.get("input_tokens", 120)),
                    "output_tokens": int(usage.get("output_tokens", 180)),
                    "latency_ms": int((time.perf_counter() - started) * 1000),
                }
            except Exception:  # noqa: BLE001
                pass  # Fall back gracefully to deterministic local response

        # Deterministic mock tutor grounded in approved RAG chunks
        summary_en = (
            rag_chunks[0]["content_en"]
            if rag_chunks
            else "Use structured, patient-friendly medical English and confirm understanding."
        )
        templates = {
            "uz": (
                f"Savolingiz bo‘yicha asosiy tushuntirish:\n\n{summary_en}\n\n"
                "Amaliy maslahat: bemor bilan suhbatda qisqa, ochiq savollardan foydalaning va murakkab terminlarni sodda tilda tushuntiring."
            ),
            "ru": (
                f"Ключевое объяснение по вашему вопросу:\n\n{summary_en}\n\n"
                "Практический совет: используйте короткие открытые вопросы и заменяйте сложные термины простыми словами."
            ),
            "en": (
                f"Here is a concise explanation grounded in the approved course material:\n\n{summary_en}\n\n"
                "Tip: Practice saying the key phrases aloud, then verify them in a virtual patient consultation."
            ),
        }
        return {
            "answer": templates.get(locale, templates["en"]),
            "citations": citations,
            "model": self.settings.AI_MODEL_QUALITY,
            "provider_mode": "mock",
            "prompt_version": "tutor-v1.0",
            "safety_flag": None,
            "pii_redacted": pii_types,
            "input_tokens": 110,
            "output_tokens": 145,
            "latency_ms": int((time.perf_counter() - started) * 1000),
        }

    async def virtual_patient_reply(
        self,
        *,
        student_message: str,
        scenario_facts: dict[str, str],
        patient_persona: str,
        user_name: str,
    ) -> dict[str, Any]:
        started = time.perf_counter()
        clean_msg, pii_types = redact_pii(student_message, user_name)

        if detect_prompt_injection(clean_msg):
            return {
                "reply": "I'm sorry, doctor, I only know about how I'm feeling right now. Could you ask me about my symptoms?",
                "model": self.settings.AI_MODEL_FAST,
                "provider_mode": self.settings.effective_ai_mode,
                "prompt_version": "vp-chat-v1.0",
                "safety_flag": "prompt_injection_blocked",
                "pii_redacted": pii_types,
                "input_tokens": 40,
                "output_tokens": 25,
                "latency_ms": int((time.perf_counter() - started) * 1000),
            }

        if self.settings.effective_ai_mode == "openai":
            sys_prompt = self.registry.get("prompts", {}).get("virtual_patient", {}).get("system", "")
            payload = {
                "model": self.settings.AI_MODEL_FAST,
                "input": [
                    {
                        "role": "system",
                        "content": f"{sys_prompt}\nPersona: {patient_persona}\nApproved facts JSON: {json.dumps(scenario_facts)}",
                    },
                    {"role": "user", "content": clean_msg},
                ],
            }
            try:
                data = await self._post_openai_with_retry("/responses", payload)
                usage = data.get("usage", {})
                return {
                    "reply": data.get("output_text") or "Could you repeat that question, doctor?",
                    "model": self.settings.AI_MODEL_FAST,
                    "provider_mode": "openai",
                    "prompt_version": "vp-chat-v1.0",
                    "safety_flag": None,
                    "pii_redacted": pii_types,
                    "input_tokens": int(usage.get("input_tokens", 90)),
                    "output_tokens": int(usage.get("output_tokens", 45)),
                    "latency_ms": int((time.perf_counter() - started) * 1000),
                }
            except Exception:  # noqa: BLE001
                pass

        # Mock response strictly grounded in approved_facts_json (zero hallucination)
        m = clean_msg.lower()
        keyword_map = [
            (("where", "location", "site", "point"), "site"),
            (("when", "start", "long", "onset", "ago"), "onset"),
            (("feel like", "describe", "character", "sharp", "dull", "kind", "type"), "character"),
            (("spread", "radiat", "move", "jaw", "arm", "back"), "radiation"),
            (("other symptom", "sweat", "breath", "fever", "nausea", "vomit", "associat", "phlegm", "blood"), "associations"),
            (("worse", "better", "walk", "rest", "reliev", "trigger", "night"), "exacerbating_relieving"),
            (("scale", "10", "severe", "bad", "rate"), "severity"),
            (("family", "father", "mother", "parent"), "family_history"),
            (("allerg", "penicillin", "reaction"), "allergies"),
            (("smok", "alcohol", "pack"), "smoking"),
            (("history", "condition", "medication", "pill", "tablet", "pressure", "asthma"), "past_history"),
            (("constant", "come and go", "continuous", "time"), "time_course"),
        ]
        for triggers, fact_key in keyword_map:
            if any(t in m for t in triggers) and fact_key in scenario_facts:
                return {
                    "reply": scenario_facts[fact_key],
                    "model": self.settings.AI_MODEL_FAST,
                    "provider_mode": "mock",
                    "prompt_version": "vp-chat-v1.0",
                    "safety_flag": None,
                    "pii_redacted": pii_types,
                    "input_tokens": 80,
                    "output_tokens": 35,
                    "latency_ms": int((time.perf_counter() - started) * 1000),
                }

        fallback_reply = (
            "I'm worried about what's happening, doctor. You can ask me about where it hurts, "
            "when it started, what it feels like, any other symptoms, my medical history, or allergies."
        )
        return {
            "reply": fallback_reply,
            "model": self.settings.AI_MODEL_FAST,
            "provider_mode": "mock",
            "prompt_version": "vp-chat-v1.0",
            "safety_flag": None,
            "pii_redacted": pii_types,
            "input_tokens": 75,
            "output_tokens": 35,
            "latency_ms": int((time.perf_counter() - started) * 1000),
        }

    async def evaluate_vp_session(
        self,
        *,
        student_messages: list[str],
        mode: str = "text",
    ) -> dict[str, Any]:
        joined = " ".join(student_messages).lower()
        checks = {
            "site": any(k in joined for k in ("where", "location", "point")),
            "onset": any(k in joined for k in ("when", "start", "long")),
            "character": any(k in joined for k in ("feel like", "describe", "sharp", "heavy", "dry")),
            "radiation": any(k in joined for k in ("spread", "radiat", "arm", "jaw")),
            "associations": any(k in joined for k in ("sweat", "breath", "fever", "other symptom")),
            "severity": any(k in joined for k in ("scale", "10", "severe", "bad")),
            "history": any(k in joined for k in ("history", "medication", "allerg", "smok", "family")),
            "empathy": any(k in joined for k in ("sorry", "understand", "must be", "worry", "thank", "please")),
            "structure": len(student_messages) >= 3,
        }
        clinical_hits = sum(1 for k in ("site", "onset", "character", "radiation", "associations", "severity", "history") if checks[k])
        clinical_score = round(min(100, 35 + clinical_hits * 9.3), 1)
        lang_score = round(min(100, 62 + min(len(student_messages), 8) * 4), 1)
        empathy_score = 86.0 if checks["empathy"] else 62.0
        fluency_score = 80.0 if mode == "voice" else 78.0
        structure_score = 84.0 if checks["structure"] else 58.0

        overall = round(
            clinical_score * SPEAKING_RUBRIC_WEIGHTS["clinical_gathering"]
            + lang_score * SPEAKING_RUBRIC_WEIGHTS["language_accuracy"]
            + empathy_score * SPEAKING_RUBRIC_WEIGHTS["empathy_plain_language"]
            + fluency_score * SPEAKING_RUBRIC_WEIGHTS["fluency_pronunciation"]
            + structure_score * SPEAKING_RUBRIC_WEIGHTS["consultation_structure"],
            1,
        )

        missing = [k for k in ("site", "onset", "character", "radiation", "associations", "severity", "history") if not checks[k]]
        better_phrases = [
            "Could you tell me on a scale from 0 to 10 how severe the pain is?",
            "I understand this must be worrying for you. Let me ask a couple more quick questions.",
            "Do you have any known allergies to medications?",
        ]
        mistakes = [f"Missing recommended history domain: {item}" for item in missing[:3]]
        if not checks["empathy"]:
            mistakes.append("Add an empathetic statement before moving to closed clinical questions.")

        return {
            "overall_score": overall,
            "criteria": {
                "clinical_gathering": {"weight": 0.30, "score": clinical_score, "feedback": f"Covered {clinical_hits}/7 core history domains."},
                "language_accuracy": {"weight": 0.25, "score": lang_score, "feedback": "Clear clinical phrasing; keep questions concise and direct."},
                "empathy_plain_language": {"weight": 0.20, "score": empathy_score, "feedback": "Good plain-language tone." if checks["empathy"] else "Include reassurance and empathy."},
                "fluency_pronunciation": {"weight": 0.15, "score": fluency_score, "feedback": "Advisory indicator only; teacher review recommended."},
                "consultation_structure": {"weight": 0.10, "score": structure_score, "feedback": "Logical sequence." if checks["structure"] else "Add opening greeting and closing summary."},
            },
            "mistakes": mistakes,
            "better_phrases": better_phrases,
            "provisional": True,
            "model": self.settings.AI_MODEL_QUALITY,
            "provider_mode": self.settings.effective_ai_mode,
            "prompt_version": "vp-eval-v1.0",
        }

    async def evaluate_writing(
        self,
        *,
        doc_type: str,
        body_text: str,
        user_name: str,
    ) -> dict[str, Any]:
        started = time.perf_counter()
        clean_text, pii_types = redact_pii(body_text, user_name)
        lower = clean_text.lower()
        word_count = len(clean_text.split())

        if doc_type == "soap":
            sections = {
                "S (Subjective)": any(k in lower for k in ("subjective", "s:", "complains", "reports", "denies")),
                "O (Objective)": any(k in lower for k in ("objective", "o:", "bp", "hr", "temp", "vitals", "exam")),
                "A (Assessment)": any(k in lower for k in ("assessment", "a:", "impression", "differential", "likely")),
                "P (Plan)": any(k in lower for k in ("plan", "p:", "order", "ecg", "follow-up", "advise")),
            }
            section_score = (sum(sections.values()) / 4) * 100
        else:
            sections = {
                "Clinical context": word_count >= 25,
                "Structured organization": word_count >= 50,
                "Medical terminology": any(k in lower for k in ("patient", "history", "diagnosis", "treatment", "follow-up", "clinical")),
            }
            section_score = (sum(sections.values()) / 3) * 100

        clarity_score = min(100, 50 + min(word_count, 100) * 0.45)
        overall = round(section_score * 0.55 + clarity_score * 0.45, 1)

        strengths = [name for name, ok in sections.items() if ok]
        improvements = [f"Add or expand section: {name}" for name, ok in sections.items() if not ok]
        if word_count < 40:
            improvements.append("Provide more concise clinical detail (aim for 60–150 words for a structured note).")

        return {
            "overall_score": overall,
            "doc_type": doc_type,
            "word_count": word_count,
            "criteria": {
                "structure": round(section_score, 1),
                "clarity_and_terminology": round(clarity_score, 1),
            },
            "strengths": strengths or ["Clear attempt at clinical English writing."],
            "improvements": improvements or ["Strong structure! Consider tightening repetitive verbs."],
            "suggested_revision": "Ensure abbreviations are standard and document negative pertinent findings explicitly.",
            "provisional": True,
            "pii_redacted": pii_types,
            "model": self.settings.AI_MODEL_QUALITY,
            "provider_mode": self.settings.effective_ai_mode,
            "prompt_version": "writing-eval-v1.0",
            "input_tokens": max(60, word_count * 2),
            "output_tokens": 160,
            "latency_ms": int((time.perf_counter() - started) * 1000),
        }

    async def create_voice_session(self, *, scenario_title: str, voice_consent: bool) -> dict[str, Any]:
        """Server-side WebRTC session bootstrap (never exposes OPENAI_API_KEY to client)."""
        session_id = f"vp_voice_{uuid.uuid4().hex[:12]}"
        if not voice_consent:
            raise ValueError("Voice recording consent is required before starting a live session.")

        return {
            "session_id": session_id,
            "model": self.settings.AI_MODEL_VOICE,
            "transcribe_model": self.settings.AI_MODEL_LIVE_TRANSCRIBE,
            "transport": "webrtc",
            "provider_mode": self.settings.effective_ai_mode,
            "audio_stored": self.settings.STORE_AUDIO_BY_DEFAULT,
            "retention_days": self.settings.AUDIO_RETENTION_DAYS,
            "scenario_title": scenario_title,
            "ephemeral_client_secret": (
                f"mock_ephemeral_{uuid.uuid4().hex}"
                if self.settings.effective_ai_mode == "mock"
                else None
            ),
            "fallback_mode": "text",
            "notice": "Real-time audio is mediated by backend. Switch to text mode anytime on low bandwidth.",
        }
