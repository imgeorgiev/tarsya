"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useI18n } from "@/i18n/client";

export function SortSelect({ value }: { value: string }) {
  const { t } = useI18n();
  const router = useRouter();
  const sp = useSearchParams();
  return (
    <select
      aria-label={t.search.sort}
      className="input py-2! text-sm sm:w-auto!"
      value={value}
      onChange={(e) => {
        const next = new URLSearchParams(sp.toString());
        next.set("sort", e.target.value);
        router.push(`/search?${next.toString()}`);
      }}
    >
      <option value="relevance">{t.search.sortRelevance}</option>
      <option value="newest">{t.search.sortNewest}</option>
      <option value="price_asc">{t.search.sortPriceAsc}</option>
      <option value="price_desc">{t.search.sortPriceDesc}</option>
    </select>
  );
}
