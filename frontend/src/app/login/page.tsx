"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { LogIn, KeyRound, UserPlus } from "lucide-react";
import { useApp } from "@/components/AppProvider";
import { DEMO_USERS } from "@/lib/demo-data";
import { UserRole } from "@/lib/types";

export default function LoginPage() {
  const { switchRole } = useApp();
  const router = useRouter();
  const [mode, setMode] = useState<"login" | "register" | "reset">("login");
  const [email, setEmail] = useState("student@efms.uz");
  const [password, setPassword] = useState("Student123!");
  const [message, setMessage] = useState("");

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (mode === "reset") {
      setMessage("If this email exists, a password reset link has been queued.");
      return;
    }
    const found = (Object.entries(DEMO_USERS) as Array<[UserRole, typeof DEMO_USERS.student]>).find(
      ([, u]) => u.email.toLowerCase() === email.trim().toLowerCase()
    );
    switchRole(found ? found[0] : "student");
    router.push("/");
  };

  return (
    <div className="mx-auto max-w-md py-6">
      <div className="card p-6 space-y-5">
        <div className="flex gap-1 rounded-xl bg-slate-100 p-1 text-xs font-semibold">
          {(["login", "register", "reset"] as const).map((m) => (
            <button
              key={m}
              type="button"
              onClick={() => {
                setMode(m);
                setMessage("");
              }}
              className={`flex-1 rounded-lg py-2 capitalize transition ${
                mode === m ? "bg-white text-brand-700 shadow-sm" : "text-slate-500"
              }`}
            >
              {m}
            </button>
          ))}
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          {mode === "register" && (
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-600">
                Full name
              </label>
              <input
                type="text"
                required
                placeholder="Aziza Karimova"
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
              />
            </div>
          )}
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-600">
              Email
            </label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
            />
          </div>
          {mode !== "reset" && (
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-600">
                Password
              </label>
              <input
                type="password"
                required
                minLength={8}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
              />
            </div>
          )}
          {message && (
            <p className="rounded-xl bg-emerald-50 p-3 text-xs text-emerald-800">{message}</p>
          )}
          <button type="submit" className="btn-primary w-full">
            {mode === "login" && <LogIn className="h-4 w-4" />}
            {mode === "register" && <UserPlus className="h-4 w-4" />}
            {mode === "reset" && <KeyRound className="h-4 w-4" />}
            {mode === "login" ? "Sign in" : mode === "register" ? "Create account" : "Send reset link"}
          </button>
        </form>

        <div className="border-t border-slate-100 pt-3 text-[11px] text-slate-500">
          Demo accounts: <code>student@efms.uz</code>, <code>teacher@efms.uz</code>,{" "}
          <code>editor@efms.uz</code>, <code>expert@efms.uz</code>, <code>admin@efms.uz</code>.
        </div>
      </div>
    </div>
  );
}
