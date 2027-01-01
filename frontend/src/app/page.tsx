"use client";

import Link from "next/link";
import {
  ArrowRight,
  BookOpen,
  CheckCircle2,
  ClipboardCheck,
  Clock,
  FileText,
  GraduationCap,
  Layers,
  MessageSquareHeart,
  Mic,
  Sparkles,
  Target,
  TrendingUp,
} from "lucide-react";
import { useApp } from "@/components/AppProvider";
import { ScoreRing } from "@/components/ScoreRing";
import { t } from "@/i18n/messages";
import { DEMO_PROGRESS } from "@/lib/demo-data";

const CEFR_STEPS = ["A2", "B1", "B2", "C1"] as const;

export default function DashboardPage() {
  const { locale, user } = useApp();
  const p = DEMO_PROGRESS;
  const firstName = user.full_name.split(" ")[0];
  const currentCefr = user.cefr_level || p.cefr_level;
  const cefrIdx = Math.max(0, CEFR_STEPS.indexOf(currentCefr as (typeof CEFR_STEPS)[number]));

  const skillMeta: Record<string, { label: string; color: string }> = {
    reading: { label: t(locale, "skillReading"), color: "#1e677a" },
    listening: { label: t(locale, "skillListening"), color: "#0284c7" },
    speaking: { label: t(locale, "skillSpeaking"), color: "#10b981" },
    writing: { label: t(locale, "skillWriting"), color: "#f59e0b" },
    terminology: { label: t(locale, "skillTerminology"), color: "#6366f1" },
  };

  const avgSkill = Math.round(
    Object.values(p.skills).reduce((a, b) => a + b, 0) / Object.values(p.skills).length
  );

  const steps = [
    {
      href: "/diagnostic",
      title: t(locale, "step1Title"),
      desc: t(locale, "step1Desc"),
      icon: ClipboardCheck,
      tone: "bg-sky-50 text-sky-700",
      done: Boolean(user.cefr_level),
    },
    {
      href: "/virtual-patient",
      title: t(locale, "step2Title"),
      desc: t(locale, "step2Desc"),
      icon: MessageSquareHeart,
      tone: "bg-emerald-50 text-emerald-700",
      done: false,
    },
    {
      href: "/writing",
      title: t(locale, "step3Title"),
      desc: t(locale, "step3Desc"),
      icon: FileText,
      tone: "bg-amber-50 text-amber-700",
      done: false,
    },
  ];

  const shortcuts = [
    {
      href: "/virtual-patient",
      title: t(locale, "navVP"),
      desc:
        locale === "uz"
          ? "SOCRATES bo‘yicha matnli va ovozli bemor simulyatsiyasi"
          : locale === "ru"
            ? "Симуляция приема пациента по SOCRATES (текст и голос)"
            : "SOCRATES chest pain & cough cases (text + voice WebRTC)",
      icon: MessageSquareHeart,
      iconBg: "bg-emerald-50 text-emerald-600",
      time: `~10 ${t(locale, "minuteShort")}`,
    },
    {
      href: "/writing",
      title: t(locale, "navWriting"),
      desc:
        locale === "uz"
          ? "SOAP, epikriz va yo‘llanma xatlarini AI tekshiruvi"
          : locale === "ru"
            ? "Проверка SOAP, эпикриза и направлений с ИИ"
            : "SOAP note, epicrisis & referral letter AI feedback",
      icon: FileText,
      iconBg: "bg-amber-50 text-amber-600",
      time: `~8 ${t(locale, "minuteShort")}`,
    },
    {
      href: "/tutor",
      title: t(locale, "navTutor"),
      desc:
        locale === "uz"
          ? "O‘zbek, rus va ingliz tillarida manbali tushuntirish"
          : locale === "ru"
            ? "Объяснения с источниками на UZ / RU / EN"
            : "Cited UZ/RU/EN answers from approved manuals",
      icon: GraduationCap,
      iconBg: "bg-indigo-50 text-indigo-600",
      time: `~5 ${t(locale, "minuteShort")}`,
    },
    {
      href: "/vocab",
      title: t(locale, "navVocab"),
      desc:
        locale === "uz"
          ? "Ovozli talaffuz va SM-2 fleshkartalar"
          : locale === "ru"
            ? "Озвучка произношения и карточки SM-2"
            : "Audio pronunciation & SM-2 flashcards",
      icon: Layers,
      iconBg: "bg-teal-50 text-teal-600",
      time: `~5 ${t(locale, "minuteShort")}`,
    },
    {
      href: "/courses",
      title: t(locale, "navCourses"),
      desc:
        locale === "uz"
          ? "8 ta tizimli klinik ingliz tili moduli"
          : locale === "ru"
            ? "8 структурированных модулей курса"
            : "8 structured clinical English modules",
      icon: BookOpen,
      iconBg: "bg-sky-50 text-sky-600",
      time: "A2–C1",
    },
    {
      href: "/diagnostic",
      title: t(locale, "navDiagnostic"),
      desc:
        locale === "uz"
          ? "8 savol bilan CEFR darajangizni bilib oling"
          : locale === "ru"
            ? "Определите уровень CEFR за 8 вопросов"
            : "Quick 8-question CEFR placement check",
      icon: ClipboardCheck,
      iconBg: "bg-rose-50 text-rose-600",
      time: `~4 ${t(locale, "minuteShort")}`,
    },
  ];

  return (
    <div className="space-y-7">
      {/* Hero Banner */}
      <section className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-[#164e63] via-brand-600 to-teal-500 p-6 text-white shadow-lg shadow-brand-900/10 sm:p-9">
        <div className="pointer-events-none absolute -right-12 -top-12 h-56 w-56 rounded-full bg-white/10 blur-2xl" />
        <div className="pointer-events-none absolute -bottom-16 right-24 h-44 w-44 rounded-full bg-emerald-300/20 blur-2xl" />

        <div className="relative grid gap-6 lg:grid-cols-3 lg:items-center">
          <div className="lg:col-span-2 space-y-3">
            <div className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-xs font-semibold text-white backdrop-blur-sm">
              <Sparkles className="h-3.5 w-3.5 text-emerald-200" />
              {t(locale, "welcomeHi")}, {firstName}!
            </div>
            <h1 className="text-2xl font-extrabold tracking-tight sm:text-4xl">
              {t(locale, "appName")}
            </h1>
            <p className="max-w-xl text-sm leading-relaxed text-brand-50/95 sm:text-base">
              {t(locale, "heroSubtitle")}
            </p>
            <div className="flex flex-wrap gap-3 pt-2">
              <Link
                href="/virtual-patient"
                className="inline-flex items-center gap-2 rounded-xl bg-white px-5 py-2.5 text-sm font-bold text-brand-700 shadow-sm transition hover:bg-brand-50"
              >
                <MessageSquareHeart className="h-4 w-4" />
                {t(locale, "navVP")}
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                href="/diagnostic"
                className="inline-flex items-center gap-2 rounded-xl border border-white/30 bg-white/10 px-5 py-2.5 text-sm font-semibold text-white backdrop-blur-sm transition hover:bg-white/20"
              >
                {t(locale, "navDiagnostic")}
              </Link>
            </div>
          </div>

          {/* CEFR Progress Ladder */}
          <div className="rounded-2xl border border-white/20 bg-white/10 p-5 backdrop-blur-md">
            <div className="flex items-center justify-between text-xs font-semibold text-brand-50">
              <span>{t(locale, "cefrJourneyTitle")}</span>
              <span className="rounded-lg bg-emerald-400/25 px-2 py-0.5 text-emerald-100">
                {currentCefr}
              </span>
            </div>
            <div className="mt-4 flex items-center justify-between gap-2">
              {CEFR_STEPS.map((lvl, idx) => {
                const reached = idx <= cefrIdx;
                return (
                  <div key={lvl} className="flex-1 text-center">
                    <div
                      className={`mx-auto flex h-10 w-10 items-center justify-center rounded-xl text-xs font-extrabold transition ${
                        idx === cefrIdx
                          ? "bg-white text-brand-700 shadow-md ring-4 ring-white/25"
                          : reached
                            ? "bg-emerald-400/30 text-white"
                            : "bg-white/10 text-white/60"
                      }`}
                    >
                      {lvl}
                    </div>
                  </div>
                );
              })}
            </div>
            <div className="mt-4 flex items-center justify-between border-t border-white/15 pt-3 text-xs text-brand-50/90">
              <span className="inline-flex items-center gap-1.5">
                <Mic className="h-3.5 w-3.5" />
                {t(locale, "voiceUsed")}
              </span>
              <span className="font-bold">
                {p.voice_minutes_used} / 60 {t(locale, "minuteShort")}
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* 3-Step Guided Onboarding */}
      <section className="space-y-3">
        <div>
          <h2 className="text-lg font-extrabold text-slate-900">
            {t(locale, "journeyTitle")}
          </h2>
          <p className="text-xs text-slate-500">{t(locale, "journeySub")}</p>
        </div>
        <div className="grid gap-4 md:grid-cols-3">
          {steps.map((s) => {
            const Icon = s.icon;
            return (
              <Link key={s.href} href={s.href} className="card-interactive p-5 flex items-start gap-4">
                <div className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl ${s.tone}`}>
                  <Icon className="h-5 w-5" />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="text-sm font-bold text-slate-900">{s.title}</h3>
                    {s.done && <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-500" />}
                  </div>
                  <p className="mt-1 text-xs leading-relaxed text-slate-500">{s.desc}</p>
                </div>
              </Link>
            );
          })}
        </div>
      </section>

      {/* KPI Strip */}
      <section className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <div className="card p-5">
          <div className="text-xs font-medium text-slate-500">{t(locale, "cefrLabel")}</div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-3xl font-extrabold text-brand-700">{currentCefr}</span>
            <span className="badge bg-emerald-50 text-emerald-700">A2–C1</span>
          </div>
        </div>
        <div className="card p-5">
          <div className="text-xs font-medium text-slate-500">{t(locale, "vocabDue")}</div>
          <div className="mt-2 flex items-baseline gap-1.5">
            <span className="text-3xl font-extrabold text-slate-900">5</span>
            <span className="text-xs font-semibold text-slate-500">{t(locale, "vocabDueUnit")}</span>
          </div>
        </div>
        <div className="card p-5">
          <div className="text-xs font-medium text-slate-500">{t(locale, "vpSessions")}</div>
          <div className="mt-2 text-3xl font-extrabold text-slate-900">{p.vp_sessions}</div>
        </div>
        <div className="card p-5">
          <div className="text-xs font-medium text-slate-500">{t(locale, "writingDone")}</div>
          <div className="mt-2 text-3xl font-extrabold text-slate-900">
            {p.writing_submissions}
          </div>
        </div>
      </section>

      {/* Skills Analytics + Recommendations */}
      <section className="grid gap-6 lg:grid-cols-3">
        <div className="card p-6 lg:col-span-2">
          <div className="mb-5 flex flex-wrap items-center justify-between gap-4">
            <div>
              <h2 className="flex items-center gap-2 text-base font-extrabold text-slate-900">
                <TrendingUp className="h-5 w-5 text-brand-600" />
                {t(locale, "skillsHeading")}
              </h2>
              <p className="mt-0.5 text-xs text-slate-500">{t(locale, "skillsSub")}</p>
            </div>
            <ScoreRing value={avgSkill} size={74} stroke={7} label="AVG %" />
          </div>

          <div className="space-y-4">
            {Object.entries(p.skills).map(([key, score]) => {
              const meta = skillMeta[key] || { label: key, color: "#1e677a" };
              const status =
                score >= 80
                  ? { txt: t(locale, "statusStrong"), cls: "bg-emerald-50 text-emerald-700" }
                  : score >= 70
                    ? { txt: t(locale, "statusGood"), cls: "bg-sky-50 text-sky-700" }
                    : { txt: t(locale, "statusFocus"), cls: "bg-amber-50 text-amber-800" };
              return (
                <div key={key}>
                  <div className="mb-1.5 flex items-center justify-between text-xs">
                    <span className="font-bold text-slate-800">{meta.label}</span>
                    <div className="flex items-center gap-2">
                      <span className={`badge py-0 text-[10px] ${status.cls}`}>
                        {status.txt}
                      </span>
                      <span className="w-9 text-right font-extrabold text-slate-900">
                        {score}%
                      </span>
                    </div>
                  </div>
                  <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-100">
                    <div
                      className="h-full rounded-full transition-all duration-500"
                      style={{ width: `${score}%`, backgroundColor: meta.color }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <div className="card p-6 flex flex-col justify-between bg-gradient-to-b from-white to-amber-50/30">
          <div>
            <h2 className="mb-3 flex items-center gap-2 text-base font-extrabold text-slate-900">
              <Target className="h-5 w-5 text-amber-600" />
              {t(locale, "weakTopics")}
            </h2>
            <ul className="space-y-3">
              {p.weak_topics_recommendations.map((rec, i) => (
                <li
                  key={i}
                  className="rounded-xl border border-amber-200/70 bg-amber-50/80 p-3.5 text-xs leading-relaxed text-amber-950"
                >
                  {rec}
                </li>
              ))}
            </ul>
          </div>
          <Link href="/writing" className="btn-secondary mt-5 w-full text-xs">
            {t(locale, "navWriting")}
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      </section>

      {/* Quick Practice Grid */}
      <section className="space-y-3">
        <h2 className="text-lg font-extrabold text-slate-900">
          {t(locale, "quickStart")}
        </h2>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {shortcuts.map((item) => {
            const Icon = item.icon;
            return (
              <Link
                key={item.href}
                href={item.href}
                className="card-interactive group flex flex-col justify-between p-5"
              >
                <div>
                  <div className="flex items-center justify-between">
                    <div
                      className={`flex h-11 w-11 items-center justify-center rounded-2xl transition group-hover:scale-105 ${item.iconBg}`}
                    >
                      <Icon className="h-5 w-5" />
                    </div>
                    <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2.5 py-0.5 text-[10px] font-semibold text-slate-500">
                      <Clock className="h-3 w-3" />
                      {item.time}
                    </span>
                  </div>
                  <h3 className="mt-4 text-sm font-extrabold text-slate-900">
                    {item.title}
                  </h3>
                  <p className="mt-1 text-xs leading-relaxed text-slate-500">
                    {item.desc}
                  </p>
                </div>
                <span className="mt-4 inline-flex items-center gap-1 text-xs font-bold text-brand-700 transition group-hover:translate-x-0.5">
                  {t(locale, "openLabel")}
                  <ArrowRight className="h-3.5 w-3.5" />
                </span>
              </Link>
            );
          })}
        </div>
      </section>
    </div>
  );
}
