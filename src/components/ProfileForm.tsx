"use client";

import { useActionState, useState } from "react";
import { updateProfile, type FormState } from "@/app/actions";
import { CITIES } from "@/data/vehicles";
import { useI18n } from "@/i18n/client";
import type { User } from "@/lib/types";

export function ProfileForm({ user }: { user: User }) {
  const { t, locale } = useI18n();
  const [state, action, pending] = useActionState<FormState, FormData>(updateProfile, undefined);
  const [business, setBusiness] = useState(!!user.is_business);
  return (
    <form action={action} className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label className="label" htmlFor="name">{t.auth.name}</label>
          <input id="name" name="name" defaultValue={user.name} required className="input" />
        </div>
        <div>
          <label className="label" htmlFor="email">{t.auth.email}</label>
          <input id="email" value={user.email} disabled className="input" />
        </div>
        <div>
          <label className="label" htmlFor="phone">{t.auth.phone}</label>
          <input id="phone" name="phone" type="tel" defaultValue={user.phone ?? ""} className="input" />
        </div>
        <div>
          <label className="label" htmlFor="city">{t.auth.city}</label>
          <select id="city" name="city" defaultValue={user.city ?? ""} className="input">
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
          <input id="company_name" name="company_name" defaultValue={user.company_name ?? ""} className="input" />
        </div>
      )}
      <div className="flex items-center gap-3">
        <button disabled={pending} className="btn-primary">{t.account.save}</button>
        {state?.ok && <span className="text-sm font-medium text-sell-700">✓ {t.account.saved}</span>}
      </div>
    </form>
  );
}
