"use client";

import React, { useState } from "react";
import { Flag, Check } from "lucide-react";
import { useApp } from "@/components/AppProvider";
import { t } from "@/i18n/messages";

export function ReportAiButton({
  feature,
  excerpt,
}: {
  feature: "tutor" | "vp" | "writing";
  excerpt: string;
}) {
  const { locale, addReport } = useApp();
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState("clinical_error");
  const [comment, setComment] = useState("");
  const [sent, setSent] = useState(false);

  if (sent) {
    return (
      <span className="inline-flex items-center gap-1 text-xs font-medium text-emerald-700">
        <Check className="h-3.5 w-3.5" />
        {t(locale, "reportSent")}
      </span>
    );
  }

  return (
    <div className="inline-block">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs font-medium text-slate-500 transition hover:bg-rose-50 hover:text-rose-700"
      >
        <Flag className="h-3.5 w-3.5" />
        {t(locale, "reportAi")}
      </button>
      {open && (
        <div className="mt-2 w-72 rounded-xl border border-slate-200 bg-white p-3 shadow-lg">
          <select
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            className="mb-2 w-full rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs"
          >
            <option value="clinical_error">Clinical inaccuracy</option>
            <option value="language_error">Language / grammar issue</option>
            <option value="unsafe">Unsafe / inappropriate output</option>
            <option value="other">Other</option>
          </select>
          <textarea
            rows={2}
            value={comment}
            onChange={(e) => setComment(e.target.value)}
            placeholder="Optional details..."
            className="mb-2 w-full rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs"
          />
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setOpen(false)}
              className="rounded-lg px-2.5 py-1 text-xs text-slate-500 hover:bg-slate-100"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={() => {
                addReport(feature, excerpt, reason, comment);
                setSent(true);
                setOpen(false);
              }}
              className="rounded-lg bg-rose-600 px-2.5 py-1 text-xs font-semibold text-white hover:bg-rose-700"
            >
              Submit
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
