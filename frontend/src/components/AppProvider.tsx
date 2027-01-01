"use client";

import React, { createContext, useContext, useEffect, useState } from "react";
import { DEMO_USERS } from "@/lib/demo-data";
import { checkBackendHealth } from "@/lib/api";
import { CEFRLevel, Locale, User, UserRole } from "@/lib/types";

interface ReportItem {
  id: number;
  feature: string;
  reason: string;
  excerpt: string;
  comment: string;
  status: "open" | "reviewed" | "resolved";
  created_at: string;
}

interface AppContextValue {
  locale: Locale;
  setLocale: (l: Locale) => void;
  user: User;
  switchRole: (r: UserRole) => void;
  setCefrLevel: (lvl: CEFRLevel) => void;
  backendOnline: boolean;
  reports: ReportItem[];
  addReport: (feature: string, excerpt: string, reason: string, comment: string) => void;
  updateReportStatus: (id: number, status: "open" | "reviewed" | "resolved") => void;
}

const AppContext = createContext<AppContextValue | null>(null);

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [locale, setLocale] = useState<Locale>("uz");
  const [user, setUser] = useState<User>(DEMO_USERS.student);
  const [backendOnline, setBackendOnline] = useState(false);
  const [reports, setReports] = useState<ReportItem[]>([
    {
      id: 1,
      feature: "tutor",
      reason: "clinical_error",
      excerpt: "Sample flagged explanation excerpt for expert queue.",
      comment: "Please verify dosing terminology phrasing.",
      status: "open",
      created_at: "2026-12-25",
    },
  ]);

  useEffect(() => {
    checkBackendHealth().then(setBackendOnline);
  }, []);

  const switchRole = (r: UserRole) => {
    setUser(DEMO_USERS[r]);
  };

  const setCefrLevel = (lvl: CEFRLevel) => {
    setUser((prev) => ({ ...prev, cefr_level: lvl }));
  };

  const addReport = (
    feature: string,
    excerpt: string,
    reason: string,
    comment: string
  ) => {
    setReports((prev) => [
      {
        id: Date.now(),
        feature,
        reason,
        excerpt: excerpt.slice(0, 240),
        comment,
        status: "open",
        created_at: new Date().toISOString().slice(0, 10),
      },
      ...prev,
    ]);
  };

  const updateReportStatus = (id: number, status: "open" | "reviewed" | "resolved") => {
    setReports((prev) => prev.map((r) => (r.id === id ? { ...r, status } : r)));
  };

  return (
    <AppContext.Provider
      value={{
        locale,
        setLocale,
        user,
        switchRole,
        setCefrLevel,
        backendOnline,
        reports,
        addReport,
        updateReportStatus,
      }}
    >
      {children}
    </AppContext.Provider>
  );
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error("useApp must be used within AppProvider");
  return ctx;
}
