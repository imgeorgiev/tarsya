"use client";

import Link from "next/link";
import { useActionState, useState } from "react";
import { login, register, type FormState } from "@/app/actions";
import { CITIES } from "@/data/vehicles";
import { useI18n } from "@/i18n/client";

export function LoginForm({ next }: { next?: string }) {
  const { t } = useI18n();
  const [state, action, pending] = useActionState<FormState, FormData>(login, undefined);
  return (
    <form id="login" action={action} className="space-y-4">
      <input type="hidden" name="next" value={next ?? "/"} />
      <div>
        <label className="label" htmlFor="email">{t.auth.email}</label>
        <input id="email" name="email" type="email" autoComplete="email" required className="input" />
      </div>
      <div>
        <label className="label" htmlFor="password">{t.auth.password}</label>
        <input id="password" name="password" type="password" autoComplete="current-password" required className="input" />
      </div>
      {state?.error && <p className="rounded-lg bg-red-50 px-3 py-2 text-sm font-medium text-red-700">{t.auth.invalid}</p>}
      <button type="submit" disabled={pending} className="btn-primary w-full">{t.auth.submitLogin}</button>
      <p className="text-center text-sm text-slate-500">
        {t.auth.noAccount}{" "}
        <Link href={`/register${next ? `?next=${encodeURIComponent(next)}` : ""}`} className="font-semibold text-slate-900 underline">
          {t.auth.submitRegister}
        </Link>
      </p>
    </form>
  );
}

export function RegisterForm({ next }: { next?: string }) {
  const { t, locale } = useI18n();
  const [state, action, pending] = useActionState<FormState, FormData>(register, undefined);
  const [business, setBusiness] = useState(false);
  return (
    <form action={action} className="space-y-4">
      <input type="hidden" name="next" value={next ?? "/"} />
      <div>
        <label className="label" htmlFor="name">{t.auth.name}</label>
        <input id="name" name="name" autoComplete="name" required className="input" />
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label className="label" htmlFor="email">{t.auth.email}</label>
          <input id="email" name="email" type="email" autoComplete="email" required className="input" />
        </div>
        <div>
          <label className="label" htmlFor="password">{t.auth.password}</label>
          <input id="password" name="password" type="password" autoComplete="new-password" minLength={6} required className="input" />
        </div>
        <div>
          <label className="label" htmlFor="phone">{t.auth.phone}</label>
          <input id="phone" name="phone" type="tel" autoComplete="tel" placeholder="+359 …" className="input" />
        </div>
        <div>
          <label className="label" htmlFor="city">{t.auth.city}</label>
          <select id="city" name="city" className="input" defaultValue="">
            <option value="">—</option>
            {CITIES.map((c) => (
              <option key={c.bg} value={c.bg}>{locale === "en" ? c.en : c.bg}</option>
            ))}
          </select>
        </div>
      </div>
      <label className="flex items-center gap-2 text-sm font-medium text-slate-700">
        <input type="checkbox" name="is_business" checked={business} onChange={(e) => setBusiness(e.target.checked)} className="h-4 w-4 accent-slate-900" />
        {t.auth.isBusiness}
      </label>
      {business && (
        <div>
          <label className="label" htmlFor="company_name">{t.auth.company}</label>
          <input id="company_name" name="company_name" className="input" />
        </div>
      )}
      {state?.error && (
        <p className="rounded-lg bg-red-50 px-3 py-2 text-sm font-medium text-red-700">{state.error === "exists" ? t.auth.exists : t.auth.weak}</p>
      )}
      <button type="submit" disabled={pending} className="btn-primary w-full">{t.auth.submitRegister}</button>
      <p className="text-center text-sm text-slate-500">
        {t.auth.haveAccount}{" "}
        <Link href={`/login${next ? `?next=${encodeURIComponent(next)}` : ""}`} className="font-semibold text-slate-900 underline">
          {t.auth.submitLogin}
        </Link>
      </p>
    </form>
  );
}
