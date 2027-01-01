"use client";

import { useState } from "react";
import { CheckCircle2, Flag, ShieldCheck } from "lucide-react";
import { useApp } from "@/components/AppProvider";
import { t } from "@/i18n/messages";
import { DEMO_MODULES } from "@/lib/demo-data";
import { ContentStatus } from "@/lib/types";

export default function CmsPage() {
  const { locale, user, reports, updateReportStatus } = useApp();
  const initialLessons = DEMO_MODULES.flatMap((m) =>
    m.lessons.map((l) => ({ ...l, moduleName: m.title_en }))
  );
  const [lessons, setLessons] = useState(initialLessons);

  if (!["editor", "medical_expert", "admin"].includes(user.role)) {
    return (
      <div className="card p-6 text-sm text-slate-600">
        Switch demo role to <strong>Editor</strong>, <strong>Medical Expert</strong>, or{" "}
        <strong>Admin</strong> to manage CMS & clinical approvals (F-03, F-12).
      </div>
    );
  }

  const canApprove = user.role === "medical_expert" || user.role === "admin";

  const changeStatus = (id: number, status: ContentStatus) => {
    setLessons((prev) => prev.map((l) => (l.id === id ? { ...l, status } : l)));
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold tracking-tight text-slate-900">
          {t(locale, "navCms")}
        </h1>
        <p className="mt-1 text-sm text-slate-500">{t(locale, "cmsSub")}</p>
      </div>

      <div className="card p-6 space-y-4">
        <div className="flex items-center gap-2">
          <ShieldCheck className="h-5 w-5 text-brand-600" />
          <h2 className="text-base font-bold text-slate-900">Lesson Review Workflow</h2>
        </div>
        <div className="space-y-3">
          {lessons.map((l) => (
            <div
              key={l.id}
              className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 p-4"
            >
              <div>
                <div className="text-sm font-bold text-slate-900">{l.title_en}</div>
                <div className="text-xs text-slate-500">
                  {l.moduleName} · {l.cefr_level} · Current:{" "}
                  <strong className="uppercase">{l.status}</strong>
                </div>
              </div>
              <div className="flex flex-wrap gap-2">
                {user.role === "editor" && l.status === "draft" && (
                  <button
                    type="button"
                    onClick={() => changeStatus(l.id, "in_review")}
                    className="btn-secondary py-1.5 text-xs"
                  >
                    Submit for Expert Review
                  </button>
                )}
                {canApprove && l.status !== "published" && (
                  <button
                    type="button"
                    onClick={() => changeStatus(l.id, "published")}
                    className="btn-primary py-1.5 text-xs"
                  >
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    Approve & Publish
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>

      <div className="card p-6 space-y-4">
        <div className="flex items-center gap-2">
          <Flag className="h-5 w-5 text-rose-600" />
          <h2 className="text-base font-bold text-slate-900">
            AI Error & Safety Reports (F-12)
          </h2>
        </div>
        <div className="space-y-3">
          {reports.map((r) => (
            <div
              key={r.id}
              className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 space-y-2"
            >
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                <span className="font-bold text-slate-900 uppercase">
                  {r.feature} · {r.reason}
                </span>
                <span
                  className={`badge ${
                    r.status === "resolved"
                      ? "bg-emerald-50 text-emerald-700"
                      : "bg-rose-50 text-rose-700"
                  }`}
                >
                  {r.status}
                </span>
              </div>
              <p className="text-xs italic text-slate-600">“{r.excerpt}”</p>
              {r.comment && <p className="text-xs text-slate-700">Note: {r.comment}</p>}
              {canApprove && r.status !== "resolved" && (
                <button
                  type="button"
                  onClick={() => updateReportStatus(r.id, "resolved")}
                  className="btn-secondary py-1 text-xs"
                >
                  Mark Resolved
                </button>
              )}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
