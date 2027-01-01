"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  BookOpen,
  ClipboardCheck,
  FileText,
  GraduationCap,
  Info,
  LayoutDashboard,
  Layers,
  LogIn,
  Menu,
  MessageSquareHeart,
  ShieldCheck,
  Sparkles,
  Stethoscope,
  Users,
  X,
} from "lucide-react";
import { useApp } from "@/components/AppProvider";
import { t } from "@/i18n/messages";
import { Locale, UserRole } from "@/lib/types";

interface NavItem {
  href: string;
  key: string;
  icon: React.ComponentType<{ className?: string }>;
  roles?: UserRole[];
  highlight?: boolean;
}

const NAV_GROUPS: Array<{ titleKey: string; items: NavItem[] }> = [
  {
    titleKey: "groupLearn",
    items: [
      { href: "/", key: "navDashboard", icon: LayoutDashboard },
      { href: "/diagnostic", key: "navDiagnostic", icon: ClipboardCheck },
      { href: "/courses", key: "navCourses", icon: BookOpen },
      { href: "/vocab", key: "navVocab", icon: Layers },
    ],
  },
  {
    titleKey: "groupPractice",
    items: [
      { href: "/virtual-patient", key: "navVP", icon: MessageSquareHeart, highlight: true },
      { href: "/tutor", key: "navTutor", icon: GraduationCap },
      { href: "/writing", key: "navWriting", icon: FileText },
    ],
  },
  {
    titleKey: "groupManage",
    items: [
      { href: "/teacher", key: "navTeacher", icon: Users, roles: ["teacher", "admin"] },
      { href: "/cms", key: "navCms", icon: Stethoscope, roles: ["editor", "medical_expert", "admin"] },
      { href: "/admin", key: "navAdmin", icon: ShieldCheck, roles: ["admin"] },
    ],
  },
];

const ROLE_LABELS: Record<UserRole, string> = {
  student: "Student (Talaba)",
  teacher: "Teacher (O‘qituvchi)",
  editor: "Editor (Muharrir)",
  medical_expert: "Medical Expert",
  admin: "Administrator",
};

export function AppShell({ children }: { children: React.ReactNode }) {
  const { locale, setLocale, user, switchRole, backendOnline } = useApp();
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [showFullDisclaimer, setShowFullDisclaimer] = useState(false);

  const initials = user.full_name
    .split(" ")
    .map((p) => p[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  return (
    <div className="min-h-screen flex">
      {/* Mobile overlay */}
      {mobileOpen && (
        <div
          className="fixed inset-0 z-30 bg-slate-900/40 backdrop-blur-[1px] lg:hidden"
          onClick={() => setMobileOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside
        className={`fixed inset-y-0 left-0 z-40 w-[268px] transform border-r border-slate-200/80 bg-white/95 backdrop-blur transition-transform duration-200 lg:sticky lg:top-0 lg:h-screen lg:translate-x-0 ${
          mobileOpen ? "translate-x-0" : "-translate-x-full"
        } flex flex-col`}
      >
        <div className="flex items-center justify-between px-5 py-5">
          <Link href="/" className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-gradient-to-br from-brand-600 to-teal-500 text-white shadow-md shadow-brand-600/20">
              <Stethoscope className="h-5 w-5" />
            </div>
            <div className="leading-tight">
              <div className="text-base font-extrabold tracking-tight text-slate-900">
                EFMS
              </div>
              <div className="text-[11px] font-medium text-slate-400">
                Medical English AI
              </div>
            </div>
          </Link>
          <button
            type="button"
            aria-label="Close navigation"
            className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 lg:hidden"
            onClick={() => setMobileOpen(false)}
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <nav className="flex-1 overflow-y-auto px-3 pb-4 space-y-5">
          {NAV_GROUPS.map((group) => {
            const visibleItems = group.items.filter(
              (item) => !item.roles || item.roles.includes(user.role)
            );
            if (visibleItems.length === 0) return null;
            return (
              <div key={group.titleKey}>
                <div className="mb-1.5 px-3 text-[10px] font-bold uppercase tracking-widest text-slate-400">
                  {t(locale, group.titleKey)}
                </div>
                <div className="space-y-0.5">
                  {visibleItems.map((item) => {
                    const Icon = item.icon;
                    const active = pathname === item.href;
                    return (
                      <Link
                        key={item.href}
                        href={item.href}
                        onClick={() => setMobileOpen(false)}
                        className={`group flex items-center justify-between rounded-xl px-3 py-2.5 text-sm font-medium transition-all ${
                          active
                            ? "bg-brand-600 text-white shadow-sm shadow-brand-600/20"
                            : "text-slate-600 hover:bg-slate-100/80 hover:text-slate-900"
                        }`}
                      >
                        <span className="flex items-center gap-3">
                          <Icon
                            className={`h-[18px] w-[18px] shrink-0 ${
                              active
                                ? "text-white"
                                : "text-slate-400 group-hover:text-brand-600"
                            }`}
                          />
                          <span>{t(locale, item.key)}</span>
                        </span>
                        {item.highlight && !active && (
                          <Sparkles className="h-3.5 w-3.5 text-emerald-500" />
                        )}
                      </Link>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </nav>

        {/* Profile & Demo role switcher */}
        <div className="border-t border-slate-100 bg-slate-50/70 p-4 space-y-3">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-brand-100 text-xs font-extrabold text-brand-700">
              {initials}
            </div>
            <div className="min-w-0 flex-1">
              <div className="truncate text-xs font-bold text-slate-900">
                {user.full_name}
              </div>
              <div className="flex items-center gap-1.5">
                <span className="text-[11px] text-slate-500 capitalize">
                  {user.role.replace("_", " ")}
                </span>
                {user.cefr_level && (
                  <span className="rounded-md bg-emerald-100 px-1.5 py-0 text-[10px] font-bold text-emerald-800">
                    {user.cefr_level}
                  </span>
                )}
              </div>
            </div>
          </div>

          <div>
            <label className="mb-1 block text-[10px] font-bold uppercase tracking-wider text-slate-400">
              {t(locale, "roleSwitch")}
            </label>
            <select
              aria-label="Switch demo role"
              value={user.role}
              onChange={(e) => switchRole(e.target.value as UserRole)}
              className="w-full rounded-xl border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 focus:border-brand-500 focus:outline-none"
            >
              {(Object.keys(ROLE_LABELS) as UserRole[]).map((r) => (
                <option key={r} value={r}>
                  {ROLE_LABELS[r]}
                </option>
              ))}
            </select>
          </div>

          <Link
            href="/login"
            onClick={() => setMobileOpen(false)}
            className="flex items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-600 transition hover:bg-slate-50 hover:text-brand-700"
          >
            <LogIn className="h-3.5 w-3.5" />
            {t(locale, "loginLink")}
          </Link>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="sticky top-0 z-20 flex flex-wrap items-center justify-between gap-3 border-b border-slate-200/70 bg-white/80 px-4 py-3 backdrop-blur-md sm:px-8">
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              aria-label="Open navigation"
              onClick={() => setMobileOpen(true)}
              className="rounded-xl p-2 text-slate-600 hover:bg-slate-100 lg:hidden"
            >
              <Menu className="h-5 w-5" />
            </button>

            <span
              className={`badge ${
                backendOnline
                  ? "bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200"
                  : "bg-sky-50 text-sky-700 ring-1 ring-sky-200"
              }`}
            >
              <span
                className={`h-1.5 w-1.5 rounded-full ${
                  backendOnline ? "bg-emerald-500" : "bg-sky-500"
                }`}
              />
              {backendOnline ? t(locale, "liveBadge") : t(locale, "demoBadge")}
            </span>

            <button
              type="button"
              onClick={() => setShowFullDisclaimer((v) => !v)}
              className="hidden sm:inline-flex items-center gap-1 rounded-full border border-amber-200/80 bg-amber-50/80 px-2.5 py-0.5 text-[11px] font-semibold text-amber-800 transition hover:bg-amber-100"
            >
              <Info className="h-3 w-3" />
              {t(locale, "disclaimerShort")}
            </button>
          </div>

          <div className="flex items-center gap-2">
            <div className="inline-flex rounded-xl border border-slate-200 bg-slate-100/80 p-0.5">
              {(["uz", "ru", "en"] as Locale[]).map((l) => (
                <button
                  key={l}
                  type="button"
                  onClick={() => setLocale(l)}
                  className={`rounded-lg px-2.5 py-1 text-xs font-bold uppercase transition ${
                    locale === l
                      ? "bg-white text-brand-700 shadow-sm"
                      : "text-slate-500 hover:text-slate-800"
                  }`}
                >
                  {l}
                </button>
              ))}
            </div>
          </div>
        </header>

        {showFullDisclaimer && (
          <div className="mx-4 mt-3 flex items-start justify-between gap-3 rounded-xl border border-amber-200 bg-amber-50 px-4 py-2.5 text-xs text-amber-900 sm:mx-8 animate-fade-in">
            <p>
              <strong>{t(locale, "disclaimerTitle")}:</strong> {t(locale, "disclaimerText")}
            </p>
            <button
              type="button"
              onClick={() => setShowFullDisclaimer(false)}
              className="text-amber-700 hover:text-amber-900"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        )}

        <main className="flex-1 p-4 sm:p-8 max-w-6xl w-full mx-auto animate-fade-in">
          {children}
        </main>
      </div>
    </div>
  );
}
