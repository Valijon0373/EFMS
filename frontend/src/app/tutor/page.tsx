"use client";

import { useState } from "react";
import { BookMarked, GraduationCap, Send } from "lucide-react";
import { useApp } from "@/components/AppProvider";
import { ReportAiButton } from "@/components/ReportAiButton";
import { t } from "@/i18n/messages";
import { localTutorReply } from "@/lib/api";

interface TutorMsg {
  role: "user" | "assistant";
  content: string;
  citations?: Array<{ title: string; ref: string }>;
  meta?: string;
}

export default function TutorPage() {
  const { locale } = useApp();
  const [input, setInput] = useState("");
  const [messages, setMessages] = useState<TutorMsg[]>([
    {
      role: "assistant",
      content:
        locale === "uz"
          ? "Salom! Men EFMS AI tyutoriman. SOCRATES, SBAR, SOAP yoki tibbiy terminlar haqida o‘zbek, rus yoki ingliz tilida so‘rang."
          : locale === "ru"
            ? "Здравствуйте! Я ИИ-тьютор EFMS. Спрашивайте о SOCRATES, SBAR, SOAP или медицинских терминах."
            : "Hello! I am your EFMS AI Tutor. Ask about SOCRATES, SBAR, SOAP notes, or medical terminology in UZ, RU, or EN.",
      citations: [
        { title: "EFMS Clinical Communication Handbook", ref: "Approved RAG Knowledge Base" },
      ],
    },
  ]);

  const send = (q?: string) => {
    const text = (q ?? input).trim();
    if (!text) return;
    const reply = localTutorReply(text, locale);
    setMessages((prev) => [
      ...prev,
      { role: "user", content: text },
      {
        role: "assistant",
        content: reply.answer,
        citations: reply.citations,
        meta: `${reply.model} · ${reply.provider_mode}`,
      },
    ]);
    setInput("");
  };

  const quickPrompts = [
    "Explain SOCRATES pain history",
    "How do I structure an SBAR handover?",
    "SOAP note sections with example",
    "Qanday dori ichishim kerak?",
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold tracking-tight text-slate-900">
          {t(locale, "navTutor")}
        </h1>
        <p className="mt-1 text-sm text-slate-500">{t(locale, "tutorSub")}</p>
      </div>

      <div className="flex flex-wrap gap-2">
        {quickPrompts.map((qp) => (
          <button
            key={qp}
            type="button"
            onClick={() => send(qp)}
            className="rounded-full border border-brand-200 bg-white px-3.5 py-1.5 text-xs font-semibold text-brand-700 shadow-sm transition hover:bg-brand-50"
          >
            {qp}
          </button>
        ))}
      </div>

      <div className="card flex flex-col min-h-[460px] overflow-hidden">
        <div className="flex-1 space-y-4 overflow-y-auto p-5">
          {messages.map((m, idx) => (
            <div
              key={idx}
              className={`flex gap-2.5 ${m.role === "user" ? "justify-end" : "justify-start"} animate-fade-in`}
            >
              {m.role === "assistant" && (
                <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-brand-600 text-white shadow-sm">
                  <GraduationCap className="h-4 w-4" />
                </div>
              )}
              <div
                className={`max-w-[82%] rounded-2xl px-4 py-3 text-sm leading-relaxed whitespace-pre-line shadow-sm ${
                  m.role === "user"
                    ? "rounded-br-md bg-brand-600 text-white"
                    : "rounded-bl-md border border-slate-200 bg-slate-50/70 text-slate-800"
                }`}
              >
                <p>{m.content}</p>
                {m.citations && m.citations.length > 0 && (
                  <div className="mt-3 space-y-1.5 border-t border-slate-200 pt-2.5">
                    {m.citations.map((c, i) => (
                      <div
                        key={i}
                        className="inline-flex items-center gap-1.5 rounded-lg bg-white px-2.5 py-1 text-[11px] font-semibold text-brand-700 ring-1 ring-brand-100"
                      >
                        <BookMarked className="h-3.5 w-3.5 shrink-0" />
                        <span>
                          {c.title} — {c.ref}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
                {m.role === "assistant" && (
                  <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
                    <ReportAiButton feature="tutor" excerpt={m.content} />
                    {m.meta && (
                      <span className="text-[10px] font-medium text-slate-400">{m.meta}</span>
                    )}
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            send();
          }}
          className="flex gap-2 border-t border-slate-100 bg-white p-4"
        >
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Ask a medical English question (UZ / RU / EN)..."
            className="input-field"
          />
          <button type="submit" className="btn-primary shrink-0">
            <Send className="h-4 w-4" />
            {t(locale, "askTutor")}
          </button>
        </form>
      </div>
    </div>
  );
}
