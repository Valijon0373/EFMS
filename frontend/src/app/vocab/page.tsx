"use client";

import { useState } from "react";
import { ChevronLeft, ChevronRight, RotateCw, Volume2 } from "lucide-react";
import { useApp } from "@/components/AppProvider";
import { t } from "@/i18n/messages";
import { DEMO_VOCAB } from "@/lib/demo-data";
import { computeSm2Local } from "@/lib/api";
import { VocabItem } from "@/lib/types";

export default function VocabPage() {
  const { locale } = useApp();
  const [terms, setTerms] = useState<VocabItem[]>(DEMO_VOCAB);
  const [index, setIndex] = useState(0);
  const [revealed, setRevealed] = useState(false);

  const card = terms[index % terms.length];
  const dueCount = terms.filter((x) => x.is_due).length;

  const speak = (text: string) => {
    if (typeof window === "undefined" || !("speechSynthesis" in window)) return;
    window.speechSynthesis.cancel();
    const utt = new SpeechSynthesisUtterance(text);
    utt.lang = "en-US";
    utt.rate = 0.88;
    window.speechSynthesis.speak(utt);
  };

  const handleRate = (quality: number) => {
    const updated = computeSm2Local(
      quality,
      card.repetitions,
      card.interval_days,
      card.ease_factor
    );
    setTerms((prev) =>
      prev.map((item) =>
        item.id === card.id ? { ...item, ...updated, is_due: quality < 3 } : item
      )
    );
    setRevealed(false);
    setIndex((i) => (i + 1) % terms.length);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-slate-900">
            {t(locale, "navVocab")}
          </h1>
          <p className="mt-1 text-sm text-slate-500">{t(locale, "vocabSub")}</p>
        </div>
        <span className="badge bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200">
          {dueCount} {t(locale, "vocabDueUnit")}
        </span>
      </div>

      {/* Flashcard Stage */}
      <div className="card mx-auto max-w-2xl overflow-hidden">
        <div className="flex items-center justify-between border-b border-slate-100 bg-slate-50/70 px-5 py-3 text-xs">
          <span className="badge bg-brand-600 text-white">{card.cefr_level}</span>
          <span className="font-semibold text-slate-500">
            {(index % terms.length) + 1} / {terms.length}
          </span>
          <div className="flex items-center gap-1">
            <button
              type="button"
              aria-label="Previous card"
              onClick={() => {
                setRevealed(false);
                setIndex((i) => (i - 1 + terms.length) % terms.length);
              }}
              className="rounded-lg p-1.5 text-slate-500 hover:bg-white hover:text-slate-900"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <button
              type="button"
              aria-label="Next card"
              onClick={() => {
                setRevealed(false);
                setIndex((i) => (i + 1) % terms.length);
              }}
              className="rounded-lg p-1.5 text-slate-500 hover:bg-white hover:text-slate-900"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        </div>

        <div className="p-7 sm:p-10 text-center space-y-5">
          <div className="space-y-3">
            <h2 className="text-4xl font-extrabold tracking-tight text-slate-900">
              {card.term_en}
            </h2>
            <div className="flex flex-wrap items-center justify-center gap-2">
              <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-medium text-slate-600">
                {card.pronunciation}
              </span>
              <button
                type="button"
                onClick={() => speak(card.term_en)}
                className="inline-flex items-center gap-1.5 rounded-full border border-brand-200 bg-brand-50 px-3 py-1 text-xs font-bold text-brand-700 transition hover:bg-brand-100"
              >
                <Volume2 className="h-3.5 w-3.5" />
                {t(locale, "listenBtn")}
              </button>
            </div>
            <div className="inline-block rounded-xl bg-teal-50 px-3 py-1 text-xs font-semibold text-teal-800">
              {card.root_origin}
            </div>
          </div>

          {!revealed ? (
            <div className="pt-2">
              <button
                type="button"
                onClick={() => setRevealed(true)}
                className="btn-primary px-6 py-3"
              >
                <RotateCw className="h-4 w-4" />
                {t(locale, "showAnswer")}
              </button>
            </div>
          ) : (
            <div className="space-y-5 text-left animate-fade-in">
              <div className="rounded-2xl border border-slate-200 bg-slate-50/80 p-5 space-y-2.5">
                <p className="text-sm font-bold text-slate-900">{card.definition_en}</p>
                <div className="grid gap-2 sm:grid-cols-2 pt-1">
                  <div className="rounded-xl bg-white p-2.5 text-xs border border-slate-100">
                    <span className="font-extrabold text-brand-700">UZ: </span>
                    <span className="text-slate-800">{card.translation_uz}</span>
                  </div>
                  <div className="rounded-xl bg-white p-2.5 text-xs border border-slate-100">
                    <span className="font-extrabold text-brand-700">RU: </span>
                    <span className="text-slate-800">{card.translation_ru}</span>
                  </div>
                </div>
                <p className="pt-1 text-xs italic text-slate-600">
                  “{card.example_sentence}”
                </p>
              </div>

              <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
                {[
                  { q: 1, label: "Again", sub: "1 d", cls: "border-rose-200 bg-rose-50 text-rose-700 hover:bg-rose-100" },
                  { q: 3, label: "Hard", sub: "1 d", cls: "border-amber-200 bg-amber-50 text-amber-800 hover:bg-amber-100" },
                  { q: 4, label: "Good", sub: card.repetitions === 0 ? "1 d" : "6 d", cls: "border-brand-200 bg-brand-50 text-brand-700 hover:bg-brand-100" },
                  { q: 5, label: "Easy", sub: "6+ d", cls: "border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100" },
                ].map((btn) => (
                  <button
                    key={btn.q}
                    type="button"
                    onClick={() => handleRate(btn.q)}
                    className={`rounded-xl border px-3 py-2.5 transition ${btn.cls}`}
                  >
                    <div className="text-xs font-extrabold">{btn.label}</div>
                    <div className="text-[10px] opacity-80">{btn.sub}</div>
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Terms overview table */}
      <div className="card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 text-slate-500">
              <tr>
                <th className="px-5 py-3 font-bold">Term</th>
                <th className="px-5 py-3 font-bold">UZ / RU</th>
                <th className="px-5 py-3 font-bold">CEFR</th>
                <th className="px-5 py-3 font-bold">SM-2 Interval</th>
                <th className="px-5 py-3 font-bold">Ease</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {terms.map((item, i) => (
                <tr
                  key={item.id}
                  onClick={() => {
                    setIndex(i);
                    setRevealed(false);
                  }}
                  className={`cursor-pointer transition hover:bg-brand-50/40 ${
                    i === index % terms.length ? "bg-brand-50/50" : ""
                  }`}
                >
                  <td className="px-5 py-3 font-bold text-slate-900">{item.term_en}</td>
                  <td className="px-5 py-3 text-slate-600">
                    {locale === "ru" ? item.translation_ru : item.translation_uz}
                  </td>
                  <td className="px-5 py-3">
                    <span className="badge bg-slate-100 text-slate-700">{item.cefr_level}</span>
                  </td>
                  <td className="px-5 py-3 font-medium text-slate-700">
                    {item.interval_days} d
                  </td>
                  <td className="px-5 py-3 font-mono text-slate-600">
                    {item.ease_factor.toFixed(2)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
