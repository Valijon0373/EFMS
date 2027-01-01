"use client";

import { useState } from "react";
import { CheckCircle2, RotateCcw } from "lucide-react";
import { useApp } from "@/components/AppProvider";
import { ScoreRing } from "@/components/ScoreRing";
import { t } from "@/i18n/messages";
import { DIAGNOSTIC_QUESTIONS } from "@/lib/demo-data";
import { localScoreDiagnostic } from "@/lib/api";
import { CEFRLevel } from "@/lib/types";

const CEFR_ORDER: CEFRLevel[] = ["A2", "B1", "B2", "C1"];

export default function DiagnosticPage() {
  const { locale, setCefrLevel } = useApp();
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [result, setResult] = useState<ReturnType<typeof localScoreDiagnostic> | null>(null);

  const answeredCount = Object.keys(answers).length;
  const pctDone = Math.round((answeredCount / DIAGNOSTIC_QUESTIONS.length) * 100);

  const handleSubmit = () => {
    const scored = localScoreDiagnostic(answers);
    setResult(scored);
    setCefrLevel(scored.assigned_cefr as CEFRLevel);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-slate-900">
            {t(locale, "navDiagnostic")}
          </h1>
          <p className="mt-1 text-sm text-slate-500">{t(locale, "diagnosticSub")}</p>
        </div>
        <span className="badge bg-brand-50 text-brand-700 ring-1 ring-brand-200">
          {answeredCount} / {DIAGNOSTIC_QUESTIONS.length}
        </span>
      </div>

      {/* Progress track */}
      <div className="card p-4">
        <div className="mb-1.5 flex justify-between text-xs font-bold text-slate-600">
          <span>Progress</span>
          <span>{pctDone}%</span>
        </div>
        <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-100">
          <div
            className="h-full rounded-full bg-gradient-to-r from-brand-600 to-emerald-500 transition-all duration-300"
            style={{ width: `${pctDone}%` }}
          />
        </div>
      </div>

      {result && (
        <div className="card border-emerald-200 bg-gradient-to-br from-emerald-50/80 to-white p-6 space-y-5 animate-fade-in">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-4">
              <ScoreRing
                value={result.score_percent}
                size={84}
                stroke={8}
                color="#059669"
              />
              <div>
                <div className="inline-flex items-center gap-1 text-xs font-bold text-emerald-700">
                  <CheckCircle2 className="h-4 w-4" />
                  Estimated CEFR Placement
                </div>
                <div className="mt-0.5 text-3xl font-extrabold text-slate-900">
                  {result.assigned_cefr}
                </div>
                <div className="text-xs text-slate-500">
                  {result.correct_count} / {result.total_questions} correct
                </div>
              </div>
            </div>
            <button
              type="button"
              onClick={() => {
                setAnswers({});
                setResult(null);
              }}
              className="btn-secondary"
            >
              <RotateCcw className="h-4 w-4" />
              Retake
            </button>
          </div>

          <div className="grid grid-cols-4 gap-2">
            {CEFR_ORDER.map((lvl) => (
              <div
                key={lvl}
                className={`rounded-xl py-2 text-center text-xs font-extrabold ${
                  lvl === result.assigned_cefr
                    ? "bg-brand-600 text-white shadow-sm"
                    : "bg-slate-100 text-slate-500"
                }`}
              >
                {lvl}
              </div>
            ))}
          </div>

          <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
            {Object.entries(result.skill_breakdown).map(([skill, pct]) => (
              <div
                key={skill}
                className="rounded-xl border border-slate-100 bg-white p-3 text-center shadow-sm"
              >
                <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                  {skill}
                </div>
                <div className="mt-1 text-lg font-extrabold text-brand-700">{pct}%</div>
              </div>
            ))}
          </div>
        </div>
      )}

      <div className="space-y-4">
        {DIAGNOSTIC_QUESTIONS.map((q, idx) => {
          const isAnswered = answers[q.id] !== undefined;
          return (
            <div
              key={q.id}
              className={`card p-5 transition ${
                isAnswered ? "border-brand-200/80" : ""
              }`}
            >
              <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                <span className="text-sm font-bold text-slate-900">
                  <span className="mr-2 inline-flex h-6 w-6 items-center justify-center rounded-lg bg-brand-50 text-xs font-extrabold text-brand-700">
                    {idx + 1}
                  </span>
                  {q.prompt}
                </span>
                <span className="badge bg-slate-100 text-slate-600">{q.skill}</span>
              </div>
              <div className="grid gap-2.5 sm:grid-cols-2">
                {q.options.map((opt, optIdx) => {
                  const selected = answers[q.id] === optIdx;
                  return (
                    <button
                      key={opt}
                      type="button"
                      onClick={() => setAnswers((prev) => ({ ...prev, [q.id]: optIdx }))}
                      className={`rounded-xl border-2 px-4 py-3 text-left text-sm transition ${
                        selected
                          ? "border-brand-600 bg-brand-50/70 font-bold text-brand-800"
                          : "border-slate-200/80 bg-white text-slate-700 hover:border-slate-300 hover:bg-slate-50"
                      }`}
                    >
                      {opt}
                    </button>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>

      <button
        type="button"
        disabled={answeredCount < DIAGNOSTIC_QUESTIONS.length}
        onClick={handleSubmit}
        className="btn-primary px-6 py-3"
      >
        {t(locale, "submitTest")} ({answeredCount}/{DIAGNOSTIC_QUESTIONS.length})
      </button>
    </div>
  );
}
