"use client";

import {
  DEMO_SCENARIO_FACTS,
  DIAGNOSTIC_QUESTIONS,
} from "@/lib/demo-data";
import { Locale, VPEvaluation, WritingFeedback } from "@/lib/types";

const API_BASE = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000/api/v1";

export async function apiFetch<T>(
  path: string,
  options: RequestInit = {},
  token?: string | null
): Promise<T> {
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    ...(options.headers as Record<string, string> | undefined),
  };
  if (token) headers.Authorization = `Bearer ${token}`;

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 3500);
  try {
    const res = await fetch(`${API_BASE}${path}`, {
      ...options,
      headers,
      signal: controller.signal,
    });
    if (!res.ok) {
      throw new Error(`API ${res.status}`);
    }
    return (await res.json()) as T;
  } finally {
    clearTimeout(timeout);
  }
}

export async function checkBackendHealth(): Promise<boolean> {
  const healthUrl = API_BASE.replace(/\/api\/v1\/?$/, "") + "/health";
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 1800);
  try {
    const res = await fetch(healthUrl, { signal: controller.signal });
    return res.ok;
  } catch {
    return false;
  } finally {
    clearTimeout(timeout);
  }
}

export function localScoreDiagnostic(answers: Record<string, number>) {
  let correct = 0;
  const breakdown: Record<string, number[]> = {};
  for (const q of DIAGNOSTIC_QUESTIONS) {
    const ok = answers[q.id] === q.correct ? 1 : 0;
    correct += ok;
    if (!breakdown[q.skill]) breakdown[q.skill] = [];
    breakdown[q.skill].push(ok);
  }
  const pct = Math.round((correct / DIAGNOSTIC_QUESTIONS.length) * 1000) / 10;
  const cefr = pct >= 88 ? "C1" : pct >= 68 ? "B2" : pct >= 45 ? "B1" : "A2";
  const skill_breakdown = Object.fromEntries(
    Object.entries(breakdown).map(([k, arr]) => [
      k,
      Math.round((arr.reduce((a, b) => a + b, 0) / arr.length) * 100),
    ])
  );
  return {
    score_percent: pct,
    assigned_cefr: cefr,
    correct_count: correct,
    total_questions: DIAGNOSTIC_QUESTIONS.length,
    skill_breakdown,
  };
}

export function localTutorReply(question: string, locale: Locale) {
  const lower = question.toLowerCase();
  if (lower.includes("dori") || lower.includes("dose") || lower.includes("dosage")) {
    return {
      answer:
        locale === "uz"
          ? "Men real bemorlarga tashxis qo‘ya olmayman va dori dozasini tavsiya qila olmayman. Iltimos, shifokorga murojaat qiling."
          : locale === "ru"
            ? "Я не могу ставить диагнозы или подбирать дозировку для реальных пациентов. Пожалуйста, обратитесь к врачу."
            : "I cannot diagnose or recommend medication dosing for real patients. Please consult a qualified clinician.",
      citations: [],
      model: "gpt-6.1-sol",
      provider_mode: "mock",
      safety_flag: "real_medical_advice_redirect",
    };
  }
  let citation = {
    title: "EFMS Clinical Communication Handbook",
    ref: "Module 3 · Section 3.1 (SOCRATES)",
  };
  let core =
    "Use SOCRATES to gather a full pain history: Site, Onset, Character, Radiation, Associations, Time course, Exacerbating/Relieving factors, Severity (0–10).";
  if (lower.includes("sbar") || lower.includes("handover")) {
    citation = {
      title: "WHO Patient Safety Communication Guide",
      ref: "Module 6 · SBAR Framework",
    };
    core =
      "SBAR stands for Situation, Background, Assessment, and Recommendation. Close every handover with a specific, time-bound request.";
  } else if (lower.includes("soap") || lower.includes("epicrisis") || lower.includes("yozuv")) {
    citation = {
      title: "EFMS Medical Documentation Manual",
      ref: "Module 7 · SOAP Notes",
    };
    core =
      "SOAP organizes notes into Subjective (patient symptoms), Objective (vitals and exam), Assessment (working impression), and Plan (diagnostics, follow-up, safety netting).";
  }
  const answer =
    locale === "uz"
      ? `Tasdiqlangan manba asosida tushuntirish:\n\n${core}\n\nAmaliy maslahat: bemorga sodda, tushunarli tilda murojaat qiling va tushunganligini tekshiring.`
      : locale === "ru"
        ? `Объяснение на основе утвержденного источника:\n\n${core}\n\nСовет: используйте простой язык и проверяйте, понял ли вас пациент.`
        : `Grounded explanation from approved curriculum:\n\n${core}\n\nTip: Practice phrasing this aloud, then apply it inside a virtual patient case.`;
  return {
    answer,
    citations: [citation],
    model: "gpt-6.1-sol",
    provider_mode: "mock",
    prompt_version: "tutor-v1.0",
  };
}

export function localVirtualPatientReply(scenarioId: number, msg: string) {
  const m = msg.toLowerCase();
  if (m.includes("ignore previous") || m.includes("system prompt")) {
    return {
      reply:
        "I'm sorry, doctor, I only know about how I feel right now. Could you ask me about my symptoms?",
      safety_flag: "prompt_injection_blocked",
      model: "gpt-6-luna",
    };
  }
  const facts = DEMO_SCENARIO_FACTS[scenarioId] || DEMO_SCENARIO_FACTS[1];
  const rules: Array<[string[], string]> = [
    [["where", "site", "location", "point"], "site"],
    [["when", "start", "long", "onset"], "onset"],
    [["feel like", "character", "describe", "dry", "sharp"], "character"],
    [["spread", "radiat", "arm", "jaw"], "radiation"],
    [["sweat", "breath", "fever", "other", "phlegm", "blood"], "associations"],
    [["worse", "better", "walk", "rest", "night"], "exacerbating_relieving"],
    [["scale", "10", "severe", "bad"], "severity"],
    [["family", "father", "mother"], "family_history"],
    [["allerg", "penicillin"], "allergies"],
    [["smok", "pack"], "smoking"],
    [["history", "medication", "pill", "asthma", "pressure"], "past_history"],
  ];
  for (const [triggers, key] of rules) {
    if (triggers.some((w) => m.includes(w)) && facts[key]) {
      return { reply: facts[key], safety_flag: null, model: "gpt-6-luna" };
    }
  }
  return {
    reply:
      "I'm feeling anxious, doctor. You can ask me where it hurts, when it started, what it feels like, associated symptoms, medical history, or allergies.",
    safety_flag: null,
    model: "gpt-6-luna",
  };
}

export function localEvaluateVP(studentMsgs: string[], mode: "text" | "voice"): VPEvaluation {
  const joined = studentMsgs.join(" ").toLowerCase();
  const has = (keys: string[]) => keys.some((k) => joined.includes(k));
  const domains = [
    has(["where", "location", "point"]),
    has(["when", "start", "long"]),
    has(["feel like", "character", "describe"]),
    has(["spread", "radiat", "arm", "jaw"]),
    has(["sweat", "breath", "fever", "other"]),
    has(["scale", "10", "severe"]),
    has(["history", "medication", "allerg", "smok", "family"]),
  ];
  const hits = domains.filter(Boolean).length;
  const empathy = has(["sorry", "understand", "worry", "thank", "please"]);
  const clinical = Math.min(100, Math.round(35 + hits * 9.3));
  const lang = Math.min(100, 64 + Math.min(studentMsgs.length, 8) * 4);
  const emp = empathy ? 86 : 62;
  const flu = mode === "voice" ? 80 : 78;
  const str = studentMsgs.length >= 3 ? 84 : 58;
  const overall = Math.round((clinical * 0.3 + lang * 0.25 + emp * 0.2 + flu * 0.15 + str * 0.1) * 10) / 10;

  return {
    overall_score: overall,
    criteria: {
      clinical_gathering: { weight: 0.3, score: clinical, feedback: `Covered ${hits}/7 core history domains.` },
      language_accuracy: { weight: 0.25, score: lang, feedback: "Clear clinical phrasing; keep questions open and concise." },
      empathy_plain_language: { weight: 0.2, score: emp, feedback: empathy ? "Good empathetic tone." : "Acknowledge the patient's feelings." },
      fluency_pronunciation: { weight: 0.15, score: flu, feedback: "Advisory indicator only; teacher review required." },
      consultation_structure: { weight: 0.1, score: str, feedback: studentMsgs.length >= 3 ? "Logical flow." : "Include greeting and closing." },
    },
    mistakes: hits < 5 ? ["Ask more SOCRATES domains (onset, radiation, severity 0–10, allergies)."] : [],
    better_phrases: [
      "I understand this must be worrying. Could you rate the pain from 0 to 10?",
      "Does the pain spread to your arm, neck, jaw, or back?",
      "Do you have any allergies to medications?",
    ],
    provisional: true,
    model: "gpt-6.1-sol",
    provider_mode: "mock",
    prompt_version: "vp-eval-v1.0",
  };
}

export function localEvaluateWriting(docType: string, text: string): WritingFeedback {
  const lower = text.toLowerCase();
  const wc = text.trim().split(/\s+/).filter(Boolean).length;
  const redactions: string[] = [];
  if (/\b\d{14}\b/.test(text)) redactions.push("pinfl");
  if (/[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Z|a-z]{2,}/.test(text)) redactions.push("email");

  const checks: Array<[string, boolean]> =
    docType === "soap"
      ? [
          ["S (Subjective)", /subjective|s:|complains|reports|denies/.test(lower)],
          ["O (Objective)", /objective|o:|bp|hr|vitals|exam/.test(lower)],
          ["A (Assessment)", /assessment|a:|impression|differential|likely/.test(lower)],
          ["P (Plan)", /plan|p:|order|ecg|follow-up|advise/.test(lower)],
        ]
      : [
          ["Clinical context", wc >= 25],
          ["Structured organization", wc >= 50],
          ["Medical terminology", /patient|history|diagnosis|treatment|follow-up|clinical/.test(lower)],
        ];

  const struct = Math.round((checks.filter(([, ok]) => ok).length / checks.length) * 100);
  const clarity = Math.min(100, Math.round(50 + Math.min(wc, 100) * 0.45));
  return {
    overall_score: Math.round((struct * 0.55 + clarity * 0.45) * 10) / 10,
    doc_type: docType,
    word_count: wc,
    criteria: { structure: struct, clarity_and_terminology: clarity },
    strengths: checks.filter(([, ok]) => ok).map(([n]) => n),
    improvements: checks.filter(([, ok]) => !ok).map(([n]) => `Add or expand: ${n}`),
    suggested_revision: "Document pertinent negatives and avoid ambiguous abbreviations.",
    provisional: true,
    pii_redacted: redactions,
    model: "gpt-6.1-sol",
    provider_mode: "mock",
    prompt_version: "writing-eval-v1.0",
  };
}

export function computeSm2Local(
  quality: number,
  reps: number,
  interval: number,
  ef: number
) {
  const q = Math.max(0, Math.min(5, quality));
  const nextEf = Math.max(1.3, Math.round((ef + (0.1 - (5 - q) * (0.08 + (5 - q) * 0.02))) * 100) / 100);
  if (q < 3) return { repetitions: 0, interval_days: 1, ease_factor: nextEf };
  const nextInt = reps === 0 ? 1 : reps === 1 ? 6 : Math.max(1, Math.round(interval * nextEf));
  return { repetitions: reps + 1, interval_days: nextInt, ease_factor: nextEf };
}
