"use client";

import { useMemo, useState } from "react";
import {
  Award,
  CheckCircle2,
  Circle,
  MessageSquare,
  Mic,
  RotateCcw,
  Send,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import { useApp } from "@/components/AppProvider";
import { ReportAiButton } from "@/components/ReportAiButton";
import { ScoreRing } from "@/components/ScoreRing";
import { t } from "@/i18n/messages";
import { DEMO_SCENARIOS } from "@/lib/demo-data";
import { localEvaluateVP, localVirtualPatientReply } from "@/lib/api";
import { VPEvaluation } from "@/lib/types";

interface ChatMsg {
  sender: "student" | "patient";
  content: string;
}

const SOCRATES_DOMAINS: Array<{
  key: string;
  label: string;
  hint: string;
  triggers: string[];
}> = [
  { key: "site", label: "Site (Joyi)", hint: "Where is the pain?", triggers: ["where", "site", "location", "point"] },
  { key: "onset", label: "Onset (Boshlanishi)", hint: "When did it start?", triggers: ["when", "start", "long", "onset"] },
  { key: "character", label: "Character (Xarakteri)", hint: "What does it feel like?", triggers: ["feel like", "describe", "character", "sharp", "heavy", "dry"] },
  { key: "radiation", label: "Radiation (Tarqalishi)", hint: "Does it spread anywhere?", triggers: ["spread", "radiat", "arm", "jaw"] },
  { key: "associations", label: "Associations (Qo‘shimcha)", hint: "Any sweating or shortness of breath?", triggers: ["sweat", "breath", "fever", "other", "phlegm", "blood"] },
  { key: "severity", label: "Severity (0–10)", hint: "Rate the pain from 0 to 10?", triggers: ["scale", "10", "severe", "bad"] },
  { key: "history", label: "History & Allergies", hint: "Any medical history or allergies?", triggers: ["history", "medication", "allerg", "smok", "family", "pill"] },
];

export default function VirtualPatientPage() {
  const { locale } = useApp();
  const [scenarioId, setScenarioId] = useState<number>(DEMO_SCENARIOS[0].id);
  const [mode, setMode] = useState<"text" | "voice">("text");
  const [voiceConsent, setVoiceConsent] = useState(false);
  const [started, setStarted] = useState(false);
  const [messages, setMessages] = useState<ChatMsg[]>([]);
  const [input, setInput] = useState("");
  const [evaluation, setEvaluation] = useState<VPEvaluation | null>(null);

  const scenario = DEMO_SCENARIOS.find((s) => s.id === scenarioId) || DEMO_SCENARIOS[0];
  const studentJoined = useMemo(
    () =>
      messages
        .filter((m) => m.sender === "student")
        .map((m) => m.content.toLowerCase())
        .join(" "),
    [messages]
  );

  const coveredCount = SOCRATES_DOMAINS.filter((d) =>
    d.triggers.some((kw) => studentJoined.includes(kw))
  ).length;

  const handleStart = () => {
    if (mode === "voice" && !voiceConsent) return;
    setStarted(true);
    setEvaluation(null);
    setMessages([
      {
        sender: "patient",
        content: `Hello doctor, thank you for seeing me. ${scenario.chief_complaint}.`,
      },
    ]);
  };

  const handleSend = (preset?: string) => {
    const clean = (preset ?? input).trim();
    if (!clean) return;
    const reply = localVirtualPatientReply(scenario.id, clean);
    setMessages((prev) => [
      ...prev,
      { sender: "student", content: clean },
      { sender: "patient", content: reply.reply },
    ]);
    setInput("");
  };

  const handleEvaluate = () => {
    const studentMsgs = messages.filter((m) => m.sender === "student").map((m) => m.content);
    setEvaluation(localEvaluateVP(studentMsgs, mode));
  };

  const patientInitials = scenario.id === 1 ? "JM" : "EP";

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-slate-900">
            {t(locale, "navVP")}
          </h1>
          <p className="mt-1 text-sm text-slate-500">{t(locale, "vpSub")}</p>
        </div>
        <span className="badge bg-brand-50 text-brand-700 ring-1 ring-brand-200">
          30 / 25 / 20 / 15 / 10% Rubric
        </span>
      </div>

      {!started ? (
        <div className="card p-6 sm:p-7 space-y-6">
          <div className="grid gap-4 md:grid-cols-2">
            {DEMO_SCENARIOS.map((s) => {
              const selected = s.id === scenarioId;
              const av = s.id === 1 ? "JM" : "EP";
              return (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => setScenarioId(s.id)}
                  className={`rounded-2xl border-2 p-5 text-left transition-all ${
                    selected
                      ? "border-brand-600 bg-brand-50/50 shadow-sm"
                      : "border-slate-200 bg-white hover:border-slate-300"
                  }`}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <div
                        className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl text-sm font-extrabold ${
                          selected
                            ? "bg-brand-600 text-white"
                            : "bg-slate-100 text-slate-600"
                        }`}
                      >
                        {av}
                      </div>
                      <div>
                        <h3 className="text-sm font-extrabold text-slate-900">{s.title}</h3>
                        <p className="text-xs text-slate-500">{s.chief_complaint}</p>
                      </div>
                    </div>
                    <span className="badge bg-white text-slate-700 ring-1 ring-slate-200">
                      {s.cefr_level}
                    </span>
                  </div>
                  <p className="mt-3 text-xs leading-relaxed text-slate-600">
                    {s.patient_persona}
                  </p>
                  <div className="mt-3 inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-700">
                    <ShieldCheck className="h-3.5 w-3.5" />
                    Medical Expert Approved
                  </div>
                </button>
              );
            })}
          </div>

          <div className="flex flex-wrap gap-3">
            <button
              type="button"
              onClick={() => setMode("text")}
              className={`rounded-xl border-2 px-4 py-2.5 text-sm font-bold inline-flex items-center gap-2 transition ${
                mode === "text"
                  ? "border-brand-600 bg-brand-50 text-brand-700"
                  : "border-slate-200 text-slate-600 hover:bg-slate-50"
              }`}
            >
              <MessageSquare className="h-4 w-4" />
              {t(locale, "textMode")}
            </button>
            <button
              type="button"
              onClick={() => setMode("voice")}
              className={`rounded-xl border-2 px-4 py-2.5 text-sm font-bold inline-flex items-center gap-2 transition ${
                mode === "voice"
                  ? "border-brand-600 bg-brand-50 text-brand-700"
                  : "border-slate-200 text-slate-600 hover:bg-slate-50"
              }`}
            >
              <Mic className="h-4 w-4" />
              {t(locale, "voiceMode")}
            </button>
          </div>

          {mode === "voice" && (
            <label className="flex items-start gap-3 rounded-2xl border border-amber-200 bg-amber-50/90 p-4 text-xs leading-relaxed text-amber-950">
              <input
                type="checkbox"
                checked={voiceConsent}
                onChange={(e) => setVoiceConsent(e.target.checked)}
                className="mt-0.5 h-4 w-4 rounded border-amber-400 accent-brand-600"
              />
              <span>
                {t(locale, "voiceConsent")}{" "}
                <span className="font-semibold">
                  (Model: <code>gpt-live-1.2</code> + <code>gpt-live-transcribe</code>)
                </span>
              </span>
            </label>
          )}

          <button
            type="button"
            disabled={mode === "voice" && !voiceConsent}
            onClick={handleStart}
            className="btn-primary px-6 py-3"
          >
            <Sparkles className="h-4 w-4" />
            {t(locale, "startSession")}
          </button>
        </div>
      ) : (
        <div className="grid gap-6 lg:grid-cols-3">
          {/* Chat Card */}
          <div className="card flex flex-col lg:col-span-2 min-h-[500px] overflow-hidden">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 bg-slate-50/70 px-5 py-3.5">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-brand-600 text-xs font-extrabold text-white">
                  {patientInitials}
                </div>
                <div>
                  <h2 className="text-sm font-extrabold text-slate-900">{scenario.title}</h2>
                  <p className="text-[11px] text-slate-500">
                    {mode.toUpperCase()} · Covered {coveredCount}/{SOCRATES_DOMAINS.length} domains
                  </p>
                </div>
              </div>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={handleEvaluate}
                  className="btn-primary py-2 text-xs"
                >
                  <Award className="h-3.5 w-3.5" />
                  {t(locale, "evaluateSession")}
                </button>
                <button
                  type="button"
                  onClick={() => setStarted(false)}
                  className="btn-secondary py-2 text-xs"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  {t(locale, "resetSession")}
                </button>
              </div>
            </div>

            <div className="flex-1 space-y-3.5 overflow-y-auto p-5">
              {messages.map((m, idx) => (
                <div
                  key={idx}
                  className={`flex ${m.sender === "student" ? "justify-end" : "justify-start"} animate-fade-in`}
                >
                  <div
                    className={`max-w-[82%] rounded-2xl px-4 py-3 text-sm leading-relaxed shadow-sm ${
                      m.sender === "student"
                        ? "rounded-br-md bg-brand-600 text-white"
                        : "rounded-bl-md border border-slate-200 bg-white text-slate-800"
                    }`}
                  >
                    <p>{m.content}</p>
                    {m.sender === "patient" && (
                      <div className="mt-1.5 border-t border-slate-100 pt-1">
                        <ReportAiButton feature="vp" excerpt={m.content} />
                      </div>
                    )}
                  </div>
                </div>
              ))}
            </div>

            {/* Quick Starter Chips */}
            <div className="border-t border-slate-100 bg-slate-50/60 px-4 pt-3 pb-2">
              <div className="mb-1.5 text-[10px] font-bold uppercase tracking-wider text-slate-400">
                {t(locale, "vpStarterTitle")}
              </div>
              <div className="flex flex-wrap gap-1.5">
                {SOCRATES_DOMAINS.filter(
                  (d) => !d.triggers.some((kw) => studentJoined.includes(kw))
                )
                  .slice(0, 4)
                  .map((d) => (
                    <button
                      key={d.key}
                      type="button"
                      onClick={() => handleSend(d.hint)}
                      className="rounded-full border border-brand-200 bg-white px-3 py-1 text-[11px] font-semibold text-brand-700 transition hover:bg-brand-50"
                    >
                      {d.hint}
                    </button>
                  ))}
              </div>
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                handleSend();
              }}
              className="flex gap-2 border-t border-slate-100 bg-white p-4"
            >
              <input
                type="text"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder="Ask the patient a question in English..."
                className="input-field"
              />
              <button type="submit" className="btn-primary shrink-0">
                <Send className="h-4 w-4" />
              </button>
            </form>
          </div>

          {/* Right Panel: Live SOCRATES Map + Rubric */}
          <div className="space-y-4">
            <div className="card p-5 space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="text-xs font-extrabold uppercase tracking-wider text-slate-700">
                  {t(locale, "vpChecklistTitle")}
                </h3>
                <span className="badge bg-brand-50 text-brand-700">
                  {coveredCount}/{SOCRATES_DOMAINS.length}
                </span>
              </div>
              <p className="text-[11px] text-slate-500">{t(locale, "vpChecklistHint")}</p>
              <div className="space-y-2">
                {SOCRATES_DOMAINS.map((d) => {
                  const done = d.triggers.some((kw) => studentJoined.includes(kw));
                  return (
                    <button
                      key={d.key}
                      type="button"
                      onClick={() => handleSend(d.hint)}
                      className={`w-full flex items-center gap-2.5 rounded-xl border px-3 py-2 text-left text-xs transition ${
                        done
                          ? "border-emerald-200 bg-emerald-50/70 text-emerald-900"
                          : "border-slate-200 bg-white text-slate-600 hover:border-brand-300"
                      }`}
                    >
                      {done ? (
                        <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
                      ) : (
                        <Circle className="h-4 w-4 shrink-0 text-slate-300" />
                      )}
                      <span className="font-semibold">{d.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {evaluation && (
              <div className="card p-5 space-y-4 border-emerald-200 bg-gradient-to-b from-emerald-50/50 to-white animate-fade-in">
                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="text-sm font-extrabold text-slate-900">
                      {t(locale, "vpRubricTitle")}
                    </h3>
                    <p className="text-[11px] text-slate-500">
                      {evaluation.model} · {evaluation.prompt_version}
                    </p>
                  </div>
                  <ScoreRing
                    value={evaluation.overall_score}
                    size={72}
                    stroke={7}
                    color="#059669"
                  />
                </div>
                <p className="rounded-xl border border-amber-200 bg-amber-50 p-2.5 text-[11px] leading-relaxed text-amber-900">
                  {t(locale, "provisionalNote")}
                </p>
                <div className="space-y-2.5">
                  {Object.entries(evaluation.criteria).map(([key, c]) => (
                    <div key={key} className="text-xs">
                      <div className="mb-1 flex justify-between font-bold text-slate-800">
                        <span className="capitalize">{key.replace(/_/g, " ")}</span>
                        <span>
                          {c.score} · {Math.round(c.weight * 100)}%
                        </span>
                      </div>
                      <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-200/70">
                        <div
                          className="h-full rounded-full bg-brand-600"
                          style={{ width: `${c.score}%` }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
                <div className="border-t border-slate-200 pt-3">
                  <div className="text-[11px] font-bold text-slate-800">
                    Better clinical phrases:
                  </div>
                  <ul className="mt-1.5 space-y-1.5 text-[11px] text-slate-600">
                    {evaluation.better_phrases.map((bp, i) => (
                      <li key={i} className="rounded-lg bg-slate-50 px-2.5 py-1.5">
                        “{bp}”
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
