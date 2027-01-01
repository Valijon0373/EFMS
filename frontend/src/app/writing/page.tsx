"use client";

import { useMemo, useState } from "react";
import { CheckCircle2, Circle, Sparkles } from "lucide-react";
import { useApp } from "@/components/AppProvider";
import { ReportAiButton } from "@/components/ReportAiButton";
import { ScoreRing } from "@/components/ScoreRing";
import { t } from "@/i18n/messages";
import { localEvaluateWriting } from "@/lib/api";
import { WritingFeedback } from "@/lib/types";

const SAMPLE_SOAP = `S: 54-year-old male complains of squeezing central chest pain radiating to the left arm for 2 hours. Denies vomiting or fever. Reports mild dyspnea and sweating.
O: BP 148/92 mmHg, HR 96 bpm, SpO2 97% on room air. Appears anxious.
A: Acute coronary syndrome suspected; differential includes unstable angina and musculoskeletal pain.
P: Urgent ECG, cardiac troponin series, continuous monitoring, cardiology consultation, and close follow-up.`;

export default function WritingPage() {
  const { locale } = useApp();
  const [docType, setDocType] = useState("soap");
  const [title, setTitle] = useState("SOAP Note — Chest Pain Case");
  const [body, setBody] = useState(SAMPLE_SOAP);
  const [feedback, setFeedback] = useState<WritingFeedback | null>(null);

  const soapChecks = useMemo(() => {
    const l = body.toLowerCase();
    return [
      { code: "S", label: "Subjective", ok: /subjective|s:|complains|reports|denies/.test(l) },
      { code: "O", label: "Objective", ok: /objective|o:|bp|hr|vitals|exam/.test(l) },
      { code: "A", label: "Assessment", ok: /assessment|a:|impression|differential|likely/.test(l) },
      { code: "P", label: "Plan", ok: /plan|p:|order|ecg|follow-up|advise/.test(l) },
    ];
  }, [body]);

  const wordCount = body.trim().split(/\s+/).filter(Boolean).length;

  const evaluate = () => {
    if (body.trim().length < 15) return;
    setFeedback(localEvaluateWriting(docType, body));
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold tracking-tight text-slate-900">
          {t(locale, "navWriting")}
        </h1>
        <p className="mt-1 text-sm text-slate-500">{t(locale, "writingSub")}</p>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <div className="card p-6 space-y-4">
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-bold text-slate-600">
                Document Type
              </label>
              <select
                value={docType}
                onChange={(e) => setDocType(e.target.value)}
                className="input-field"
              >
                <option value="soap">SOAP Note</option>
                <option value="epicrisis">Epicrisis (Discharge Summary)</option>
                <option value="referral">Referral Letter</option>
                <option value="essay">Academic Essay / Abstract</option>
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-bold text-slate-600">
                Title
              </label>
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="input-field"
              />
            </div>
          </div>

          {docType === "soap" && (
            <div className="grid grid-cols-4 gap-2">
              {soapChecks.map((s) => (
                <div
                  key={s.code}
                  className={`flex items-center justify-center gap-1.5 rounded-xl border px-2 py-2 text-xs font-bold transition ${
                    s.ok
                      ? "border-emerald-200 bg-emerald-50 text-emerald-800"
                      : "border-slate-200 bg-slate-50 text-slate-400"
                  }`}
                >
                  {s.ok ? (
                    <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
                  ) : (
                    <Circle className="h-3.5 w-3.5" />
                  )}
                  <span>{s.code}</span>
                </div>
              ))}
            </div>
          )}

          <div>
            <div className="mb-1 flex items-center justify-between">
              <label className="text-xs font-bold text-slate-600">Draft</label>
              <span className="text-[11px] font-medium text-slate-400">
                {wordCount} words
              </span>
            </div>
            <textarea
              rows={10}
              value={body}
              onChange={(e) => setBody(e.target.value)}
              className="input-field leading-relaxed"
            />
          </div>

          <button type="button" onClick={evaluate} className="btn-primary w-full py-3">
            <Sparkles className="h-4 w-4" />
            {t(locale, "checkWriting")}
          </button>
        </div>

        <div className="card p-6 flex flex-col">
          {!feedback ? (
            <div className="flex flex-1 flex-col items-center justify-center text-center py-16 space-y-2">
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-brand-50 text-brand-600">
                <Sparkles className="h-6 w-6" />
              </div>
              <p className="max-w-xs text-sm text-slate-500">
                Click <strong>{t(locale, "checkWriting")}</strong> to see your structured rubric score, strengths, and tips.
              </p>
            </div>
          ) : (
            <div className="space-y-5 animate-fade-in">
              <div className="flex items-center justify-between border-b border-slate-100 pb-4">
                <div>
                  <span className="text-xs font-bold uppercase tracking-wider text-slate-400">
                    AI Provisional Score
                  </span>
                  <div className="mt-1 text-lg font-extrabold text-slate-900 uppercase">
                    {feedback.doc_type} · {feedback.word_count} words
                  </div>
                </div>
                <ScoreRing
                  value={feedback.overall_score}
                  size={84}
                  stroke={8}
                  color={feedback.overall_score >= 75 ? "#059669" : "#f59e0b"}
                />
              </div>

              <p className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs leading-relaxed text-amber-900">
                {t(locale, "provisionalNote")}
              </p>

              {feedback.pii_redacted.length > 0 && (
                <p className="rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs text-rose-800">
                  PII redacted automatically: {feedback.pii_redacted.join(", ")}.
                </p>
              )}

              <div className="grid grid-cols-2 gap-3">
                <div className="rounded-2xl bg-slate-50 p-4">
                  <div className="text-[11px] font-bold text-slate-500">Structure</div>
                  <div className="mt-1 text-2xl font-extrabold text-slate-900">
                    {feedback.criteria.structure}%
                  </div>
                </div>
                <div className="rounded-2xl bg-slate-50 p-4">
                  <div className="text-[11px] font-bold text-slate-500">Clarity & Terms</div>
                  <div className="mt-1 text-2xl font-extrabold text-slate-900">
                    {feedback.criteria.clarity_and_terminology}%
                  </div>
                </div>
              </div>

              <div>
                <h3 className="text-xs font-extrabold uppercase tracking-wider text-emerald-700">
                  {t(locale, "writingStrengths")}
                </h3>
                <ul className="mt-2 space-y-1.5 text-xs text-slate-700">
                  {feedback.strengths.map((s) => (
                    <li
                      key={s}
                      className="flex items-center gap-2 rounded-lg bg-emerald-50/70 px-3 py-1.5 text-emerald-900"
                    >
                      <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600 shrink-0" />
                      {s}
                    </li>
                  ))}
                </ul>
              </div>

              <div>
                <h3 className="text-xs font-extrabold uppercase tracking-wider text-amber-700">
                  {t(locale, "writingImprove")}
                </h3>
                <ul className="mt-2 space-y-1.5 text-xs text-slate-700">
                  {feedback.improvements.map((s) => (
                    <li
                      key={s}
                      className="rounded-lg bg-amber-50/70 px-3 py-1.5 text-amber-950"
                    >
                      • {s}
                    </li>
                  ))}
                </ul>
              </div>

              <div className="flex items-center justify-between border-t border-slate-100 pt-3">
                <ReportAiButton feature="writing" excerpt={body} />
                <span className="text-[10px] font-medium text-slate-400">
                  {feedback.model} · {feedback.prompt_version}
                </span>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
