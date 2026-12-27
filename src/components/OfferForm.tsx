"use client";

import { useActionState } from "react";
import { CheckCircle2, Send } from "lucide-react";
import { makeOffer, type FormState } from "@/app/actions";
import { CONDITIONS } from "@/data/vehicles";
import { useI18n } from "@/i18n/client";

export function OfferForm({ listingId, existing }: { listingId: number; existing?: { price: number; message: string; condition: string | null } }) {
  const { t } = useI18n();
  const [state, action, pending] = useActionState<FormState, FormData>(makeOffer, undefined);
  return (
    <form action={action} className="space-y-3">
      <input type="hidden" name="listing_id" value={listingId} />
      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className="label" htmlFor="offer-price">{t.listing.offerPrice}</label>
          <input id="offer-price" name="price" type="number" inputMode="decimal" min={0} step="0.01" required defaultValue={existing?.price} className="input" />
        </div>
        <div>
          <label className="label" htmlFor="offer-cond">{t.listing.condition}</label>
          <select id="offer-cond" name="cond" defaultValue={existing?.condition ?? "USED"} className="input">
            {CONDITIONS.filter((c) => c !== "ANY").map((c) => (
              <option key={c} value={c}>{t.conditions[c]}</option>
            ))}
          </select>
        </div>
      </div>
      <div>
        <label className="label" htmlFor="offer-msg">{t.listing.offerMessage}</label>
        <textarea id="offer-msg" name="message" rows={3} defaultValue={existing?.message} className="input resize-y" />
      </div>
      {state?.ok ? (
        <p className="flex items-center gap-2 rounded-lg bg-sell-50 px-3 py-2 text-sm font-medium text-sell-700">
          <CheckCircle2 className="h-4 w-4" />
          {t.listing.offerSent}
        </p>
      ) : null}
      <button disabled={pending} className="btn-want w-full">
        <Send className="h-4 w-4" />
        {t.listing.offerSend}
      </button>
    </form>
  );
}
