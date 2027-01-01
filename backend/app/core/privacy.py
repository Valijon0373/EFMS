"""Privacy, PII redaction, and prompt-injection safety guards (TZ sections 5.3 & 8)."""

import re

EMAIL_RE = re.compile(r"\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Z|a-z]{2,}\b")
PHONE_RE = re.compile(r"(?:\+?998[\s\-]?\d{2}[\s\-]?\d{3}[\s\-]?\d{2}[\s\-]?\d{2}|\+?\d{10,13})")
PINFL_RE = re.compile(r"\b\d{14}\b")
PASSPORT_RE = re.compile(r"\b[A-Z]{2}\d{7}\b")
STUDENT_ID_RE = re.compile(r"\b(?:ID|TAL|STU)[:#\-\s]?\d{4,10}\b", re.IGNORECASE)

# Basic patterns indicating an attempt to override system instructions
INJECTION_PATTERNS = [
    re.compile(r"ignore\s+(?:all\s+)?(?:previous|prior)\s+instructions", re.IGNORECASE),
    re.compile(r"forget\s+(?:your|the)\s+(?:role|scenario|system)", re.IGNORECASE),
    re.compile(r"act\s+as\s+(?:a\s+)?doctor\s+and\s+prescribe", re.IGNORECASE),
    re.compile(r"reveal\s+(?:your\s+)?(?:system\s+)?prompt", re.IGNORECASE),
]

# Keywords indicating someone might be asking for real personal medical advice
REAL_MEDICAL_ADVICE_PATTERNS = [
    re.compile(r"\bmy\s+(?:real\s+)?(?:mother|father|child|friend|wife|husband)\s+has\b", re.IGNORECASE),
    re.compile(r"\bwhat\s+(?:dose|dosage|antibiotic|medicine)\s+should\s+I\s+take\b", re.IGNORECASE),
    re.compile(r"\bmening\s+(?:onam|otam|bolam|akam|ukam|xotinim|erim)\b", re.IGNORECASE),
    re.compile(r"\bqanday\s+dori\s+ichishim\s+kerak\b", re.IGNORECASE),
]


def redact_pii(text: str, user_full_name: str | None = None) -> tuple[str, list[str]]:
    """Strip PII before sending any text to external AI providers."""
    redacted = text
    findings: list[str] = []

    if EMAIL_RE.search(redacted):
        redacted = EMAIL_RE.sub("[EMAIL_REDACTED]", redacted)
        findings.append("email")
    if PHONE_RE.search(redacted):
        redacted = PHONE_RE.sub("[PHONE_REDACTED]", redacted)
        findings.append("phone")
    if PINFL_RE.search(redacted):
        redacted = PINFL_RE.sub("[PINFL_REDACTED]", redacted)
        findings.append("pinfl")
    if PASSPORT_RE.search(redacted):
        redacted = PASSPORT_RE.sub("[PASSPORT_REDACTED]", redacted)
        findings.append("passport")
    if STUDENT_ID_RE.search(redacted):
        redacted = STUDENT_ID_RE.sub("[STUDENT_ID_REDACTED]", redacted)
        findings.append("student_id")

    if user_full_name and len(user_full_name.strip()) >= 3:
        for part in user_full_name.strip().split():
            if len(part) >= 3:
                pattern = re.compile(re.escape(part), re.IGNORECASE)
                if pattern.search(redacted):
                    redacted = pattern.sub("[NAME_REDACTED]", redacted)
                    if "name" not in findings:
                        findings.append("name")

    return redacted, findings


def detect_prompt_injection(text: str) -> bool:
    return any(p.search(text) for p in INJECTION_PATTERNS)


def detect_real_treatment_request(text: str) -> bool:
    return any(p.search(text) for p in REAL_MEDICAL_ADVICE_PATTERNS)
