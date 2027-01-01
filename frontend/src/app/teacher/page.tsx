"use client";

import { useState } from "react";
import { CheckCircle2, Clock } from "lucide-react";
import { useApp } from "@/components/AppProvider";
import { t } from "@/i18n/messages";
import { DEMO_TEACHER_SUBMISSIONS } from "@/lib/demo-data";
import { TeacherSubmission } from "@/lib/types";

export default function TeacherPage() {
  const { locale, user } = useApp();
  const [items, setItems] = useState<TeacherSubmission[]>(DEMO_TEACHER_SUBMISSIONS);
  const [draftScores, setDraftScores] = useState<Record<number, string>>({});
  const [draftNotes, setDraftNotes] = useState<Record<number, string>>({});

  if (user.role !== "teacher" && user.role !== "admin") {
    return (
      <div className="card p-6 text-sm text-slate-600">
        Switch the demo role selector in the sidebar to <strong>Teacher</strong> or{" "}
        <strong>Admin</strong> to access the Teacher Cabinet (F-10).
      </div>
    );
  }

  const approve = (id: number) => {
    setItems((prev) =>
      prev.map((item) => {
        if (item.id !== id) return item;
        const scoreVal = Number(draftScores[id] ?? item.ai_score);
        return {
          ...item,
          teacher_score: isNaN(scoreVal) ? item.ai_score : scoreVal,
          teacher_comment: draftNotes[id] ?? item.teacher_comment,
          grade_status: "teacher_approved",
        };
      })
    );
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold tracking-tight text-slate-900">
          {t(locale, "navTeacher")}
        </h1>
        <p className="mt-1 text-sm text-slate-500">{t(locale, "teacherSub")}</p>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <div className="card p-5">
          <div className="text-xs text-slate-500">Active Group</div>
          <div className="mt-1 text-lg font-bold text-slate-900">304-Davolash (B1–B2)</div>
        </div>
        <div className="card p-5">
          <div className="text-xs text-slate-500">Awaiting Confirmation</div>
          <div className="mt-1 text-2xl font-bold text-amber-600">
            {items.filter((i) => i.grade_status === "ai_provisional").length}
          </div>
        </div>
        <div className="card p-5">
          <div className="text-xs text-slate-500">Officially Approved</div>
          <div className="mt-1 text-2xl font-bold text-emerald-600">
            {items.filter((i) => i.grade_status === "teacher_approved").length}
          </div>
        </div>
      </div>

      <div className="space-y-4">
        {items.map((item) => (
          <div key={item.id} className="card p-5 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="text-sm font-bold text-slate-900">{item.title}</h2>
                <p className="text-xs text-slate-500">
                  {item.student_name} · {item.category} · AI Score:{" "}
                  <strong>{item.ai_score}</strong>
                </p>
              </div>
              <span
                className={`badge ${
                  item.grade_status === "teacher_approved"
                    ? "bg-emerald-50 text-emerald-700"
                    : "bg-amber-50 text-amber-800"
                }`}
              >
                {item.grade_status === "teacher_approved" ? (
                  <CheckCircle2 className="h-3.5 w-3.5" />
                ) : (
                  <Clock className="h-3.5 w-3.5" />
                )}
                {item.grade_status === "teacher_approved"
                  ? `Official: ${item.teacher_score}`
                  : "AI Provisional"}
              </span>
            </div>
            <p className="rounded-xl bg-slate-50 p-3 text-xs text-slate-600">
              {item.excerpt}
            </p>
            <div className="flex flex-wrap gap-2">
              <input
                type="number"
                min={0}
                max={100}
                placeholder={String(item.teacher_score ?? item.ai_score)}
                value={draftScores[item.id] ?? ""}
                onChange={(e) =>
                  setDraftScores((p) => ({ ...p, [item.id]: e.target.value }))
                }
                className="w-28 rounded-xl border border-slate-200 px-3 py-2 text-xs"
              />
              <input
                type="text"
                placeholder="Teacher feedback note..."
                value={draftNotes[item.id] ?? item.teacher_comment}
                onChange={(e) =>
                  setDraftNotes((p) => ({ ...p, [item.id]: e.target.value }))
                }
                className="flex-1 min-w-[200px] rounded-xl border border-slate-200 px-3 py-2 text-xs"
              />
              <button
                type="button"
                onClick={() => approve(item.id)}
                className="btn-primary py-2 text-xs"
              >
                Confirm Official Grade
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
