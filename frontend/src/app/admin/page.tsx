"use client";

import { DollarSign, Cpu, ShieldCheck, Users } from "lucide-react";
import { useApp } from "@/components/AppProvider";
import { t } from "@/i18n/messages";
import { DEMO_USERS } from "@/lib/demo-data";

export default function AdminPage() {
  const { locale, user, reports } = useApp();

  if (user.role !== "admin") {
    return (
      <div className="card p-6 text-sm text-slate-600">
        Switch demo role to <strong>Admin</strong> to view cost monitoring, limits, and configurable OpenAI models.
      </div>
    );
  }

  const modelSlots = [
    { slot: "AI_MODEL_FAST", value: "gpt-6-luna", note: "Exercises, VP text chat, classification (Responses API)" },
    { slot: "AI_MODEL_QUALITY", value: "gpt-6.1-sol", note: "Writing evaluation, speaking rubric, AI tutor (JSON)" },
    { slot: "AI_MODEL_VOICE", value: "gpt-live-1.2", note: "Real-time voice virtual patient (Live API, WebRTC)" },
    { slot: "AI_MODEL_TRANSCRIBE", value: "gpt-transcribe", note: "Audio file transcription with medical keywords" },
    { slot: "AI_MODEL_LIVE_TRANSCRIBE", value: "gpt-live-transcribe", note: "Live subtitles & transcript" },
    { slot: "AI_MODEL_MODERATION", value: "omni-moderation-latest", note: "Input/output content safety" },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold tracking-tight text-slate-900">
          {t(locale, "navAdmin")}
        </h1>
        <p className="mt-1 text-sm text-slate-500">{t(locale, "adminSub")}</p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="card p-5">
          <div className="flex items-center gap-2 text-xs text-slate-500">
            <Users className="h-4 w-4 text-brand-600" />
            Demo Users
          </div>
          <div className="mt-2 text-2xl font-bold text-slate-900">
            {Object.keys(DEMO_USERS).length}
          </div>
        </div>
        <div className="card p-5">
          <div className="flex items-center gap-2 text-xs text-slate-500">
            <DollarSign className="h-4 w-4 text-emerald-600" />
            Budget Ceiling (500 stu.)
          </div>
          <div className="mt-2 text-2xl font-bold text-slate-900">$2,330 / mo</div>
          <div className="text-[11px] text-slate-500">$3.58 / student + 30% reserve</div>
        </div>
        <div className="card p-5">
          <div className="flex items-center gap-2 text-xs text-slate-500">
            <ShieldCheck className="h-4 w-4 text-sky-600" />
            Open AI Reports
          </div>
          <div className="mt-2 text-2xl font-bold text-rose-600">
            {reports.filter((r) => r.status === "open").length}
          </div>
        </div>
        <div className="card p-5">
          <div className="flex items-center gap-2 text-xs text-slate-500">
            <Cpu className="h-4 w-4 text-indigo-600" />
            Voice Quota / Student
          </div>
          <div className="mt-2 text-2xl font-bold text-slate-900">60 min / mo</div>
        </div>
      </div>

      <div className="card p-6 space-y-4">
        <h2 className="text-base font-bold text-slate-900">
          Configurable OpenAI Model Slots (no deprecated models)
        </h2>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 text-slate-500">
              <tr>
                <th className="px-4 py-2.5 font-semibold">Env Variable</th>
                <th className="px-4 py-2.5 font-semibold">Configured Model</th>
                <th className="px-4 py-2.5 font-semibold">Purpose</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {modelSlots.map((m) => (
                <tr key={m.slot}>
                  <td className="px-4 py-3 font-mono text-[11px] text-slate-700">
                    {m.slot}
                  </td>
                  <td className="px-4 py-3">
                    <span className="badge bg-brand-50 text-brand-700 font-mono">
                      {m.value}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-slate-600">{m.note}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <div className="card p-6 space-y-3">
        <h2 className="text-base font-bold text-slate-900">Users & Roles (RBAC)</h2>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 text-slate-500">
              <tr>
                <th className="px-4 py-2.5 font-semibold">Name</th>
                <th className="px-4 py-2.5 font-semibold">Email</th>
                <th className="px-4 py-2.5 font-semibold">Role</th>
                <th className="px-4 py-2.5 font-semibold">2FA</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {Object.values(DEMO_USERS).map((u) => (
                <tr key={u.id}>
                  <td className="px-4 py-2.5 font-semibold text-slate-900">
                    {u.full_name}
                  </td>
                  <td className="px-4 py-2.5 text-slate-600">{u.email}</td>
                  <td className="px-4 py-2.5">
                    <span className="badge bg-slate-100 text-slate-700">{u.role}</span>
                  </td>
                  <td className="px-4 py-2.5">
                    {u.two_factor_enabled ? (
                      <span className="badge bg-emerald-50 text-emerald-700">Enabled</span>
                    ) : (
                      <span className="text-slate-400">Optional</span>
                    )}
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
