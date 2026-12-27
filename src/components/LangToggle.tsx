"use client";

import { useTransition } from "react";
import { useI18n } from "@/i18n/client";
import { setLocale } from "@/app/actions";

export function LangToggle({ className = "" }: { className?: string }) {
  const { locale } = useI18n();
  const [pending, start] = useTransition();
  const set = (l: "bg" | "en") => {
    if (l === locale) return;
    start(() => setLocale(l));
  };
  return (
    <div
      className={`inline-flex rounded-full border border-slate-300 bg-surface p-0.5 text-xs font-bold ${pending ? "opacity-60" : ""} ${className}`}
      role="group"
      aria-label="Language"
    >
      {(["bg", "en"] as const).map((l) => (
        <button
          key={l}
          type="button"
          onClick={() => set(l)}
          aria-pressed={locale === l}
          className={`rounded-full px-2.5 py-1 transition ${locale === l ? "bg-ink text-on-ink" : "text-slate-600 hover:text-slate-900"}`}
        >
          {l === "bg" ? "БГ" : "EN"}
        </button>
      ))}
    </div>
  );
}
