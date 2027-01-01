"use client";

import { useState } from "react";
import { BookOpen, CheckCircle2, Clock, Headphones, Target } from "lucide-react";
import { useApp } from "@/components/AppProvider";
import { t } from "@/i18n/messages";
import { DEMO_MODULES } from "@/lib/demo-data";

const LESSON_STAGES = ["Maqsad", "Lug‘at", "Matn / Audio", "Mashq", "AI Amaliyot", "Test"];

export default function CoursesPage() {
  const { locale, user } = useApp();
  const [selectedMod, setSelectedMod] = useState<number>(1);

  const current = DEMO_MODULES.find((m) => m.id === selectedMod) || DEMO_MODULES[0];
  const visibleLessons = current.lessons.filter(
    (l) => user.role !== "student" || l.status === "published"
  );

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold tracking-tight text-slate-900">
          {t(locale, "navCourses")}
        </h1>
        <p className="mt-1 text-sm text-slate-500">{t(locale, "coursesSub")}</p>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="space-y-2">
          {DEMO_MODULES.map((m) => {
            const title =
              locale === "uz" ? m.title_uz : locale === "ru" ? m.title_ru : m.title_en;
            const active = m.id === selectedMod;
            return (
              <button
                key={m.id}
                type="button"
                onClick={() => setSelectedMod(m.id)}
                className={`w-full flex items-center gap-3 rounded-2xl border p-3.5 text-left transition-all ${
                  active
                    ? "border-brand-600 bg-brand-600 text-white shadow-md shadow-brand-600/20"
                    : "border-slate-200 bg-white text-slate-800 hover:border-brand-300"
                }`}
              >
                <span
                  className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-xs font-extrabold ${
                    active ? "bg-white/20 text-white" : "bg-brand-50 text-brand-700"
                  }`}
                >
                  {String(m.order_index).padStart(2, "0")}
                </span>
                <div className="min-w-0 flex-1">
                  <div className="truncate text-sm font-bold">{title}</div>
                  <div
                    className={`text-[11px] ${
                      active ? "text-brand-100" : "text-slate-400"
                    }`}
                  >
                    {m.lessons.length} lesson(s)
                  </div>
                </div>
              </button>
            );
          })}
        </div>

        <div className="card p-6 sm:p-7 lg:col-span-2 space-y-6">
          <div>
            <span className="badge bg-brand-50 text-brand-700 ring-1 ring-brand-200">
              Module {current.order_index} / 8
            </span>
            <h2 className="mt-2.5 text-2xl font-extrabold text-slate-900">
              {locale === "uz"
                ? current.title_uz
                : locale === "ru"
                  ? current.title_ru
                  : current.title_en}
            </h2>
            <p className="mt-1.5 text-sm leading-relaxed text-slate-600">
              {locale === "uz"
                ? current.description_uz
                : locale === "ru"
                  ? current.description_ru
                  : current.description_en}
            </p>
            <div className="mt-4 flex flex-wrap gap-1.5">
              {LESSON_STAGES.map((st, idx) => (
                <span
                  key={st}
                  className="rounded-lg bg-slate-100 px-2.5 py-1 text-[11px] font-semibold text-slate-600"
                >
                  {idx + 1}. {st}
                </span>
              ))}
            </div>
          </div>

          {visibleLessons.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-slate-200 bg-slate-50/70 p-8 text-center space-y-1">
              <div className="text-sm font-bold text-slate-700">
                Draft lessons are being prepared
              </div>
              <p className="text-xs text-slate-500">
                Module content is authored in the CMS and reviewed by a medical expert before publishing.
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              {visibleLessons.map((lesson) => (
                <div
                  key={lesson.id}
                  className="rounded-2xl border border-slate-200 bg-slate-50/60 p-5 space-y-3.5"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-brand-100 text-brand-700">
                        <BookOpen className="h-4 w-4" />
                      </div>
                      <h3 className="text-sm font-extrabold text-slate-900">
                        {locale === "uz"
                          ? lesson.title_uz
                          : locale === "ru"
                            ? lesson.title_ru
                            : lesson.title_en}
                      </h3>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="badge bg-white text-slate-700 ring-1 ring-slate-200">
                        {lesson.cefr_level}
                      </span>
                      <span
                        className={`badge ${
                          lesson.status === "published"
                            ? "bg-emerald-50 text-emerald-700"
                            : "bg-amber-50 text-amber-800"
                        }`}
                      >
                        {lesson.status === "published" ? (
                          <CheckCircle2 className="h-3 w-3" />
                        ) : (
                          <Clock className="h-3 w-3" />
                        )}
                        {lesson.status}
                      </span>
                    </div>
                  </div>
                  <div className="flex items-start gap-2 rounded-xl bg-brand-50/70 p-3 text-xs text-brand-900">
                    <Target className="mt-0.5 h-3.5 w-3.5 shrink-0 text-brand-600" />
                    <span>
                      <strong>Objective:</strong> {lesson.objective}
                    </span>
                  </div>
                  <p className="text-sm leading-relaxed text-slate-700">
                    {lesson.reading_material}
                  </p>
                  {lesson.audio_script && (
                    <div className="flex items-start gap-2 rounded-xl border border-slate-200 bg-white p-3.5 text-xs italic text-slate-600">
                      <Headphones className="mt-0.5 h-4 w-4 shrink-0 text-teal-600" />
                      <span>{lesson.audio_script}</span>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
