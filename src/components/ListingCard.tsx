import Link from "next/link";
import { BadgeCheck, MapPin, MessageSquareText } from "lucide-react";
import type { Dict, Locale } from "@/i18n/dictionaries";
import { cityLabel } from "@/data/vehicles";
import { format } from "@/i18n/dictionaries";
import { timeAgo, yearRange } from "@/lib/format";
import type { ListingWithSeller } from "@/lib/types";
import { KindBadge, ListingImage, PriceTag } from "./ListingBits";

export function vehicleLine(l: ListingWithSeller, t: Dict): string {
  const parts = [l.make, l.model].filter(Boolean).join(" ");
  const years = yearRange(l.year_from, l.year_to);
  if (!parts && !years) return l.vehicle_type ? t.vehicleTypes[l.vehicle_type] : "";
  return [parts || (l.vehicle_type ? t.vehicleTypes[l.vehicle_type] : ""), years].filter(Boolean).join(" · ");
}

export function ListingCard({ l, t, locale, compact = false }: { l: ListingWithSeller; t: Dict; locale: Locale; compact?: boolean }) {
  const want = l.kind === "WANTED";
  return (
    <Link
      href={`/listings/${l.id}`}
      className={`card group flex overflow-hidden transition hover:-translate-y-0.5 hover:shadow-md ${compact ? "flex-row" : "flex-row sm:flex-col"} ${
        want ? "hover:border-want-200" : "hover:border-slate-300"
      }`}
    >
      <div className={`relative shrink-0 ${compact ? "w-28" : "w-32 sm:aspect-[4/3] sm:w-full"}`}>
        <ListingImage l={l} t={t} />
        <span className="absolute left-2 top-2">
          <KindBadge kind={l.kind} t={t} />
        </span>
      </div>
      <div className="flex min-w-0 flex-1 flex-col gap-1 p-3 sm:p-4">
        <h3 className="line-clamp-2 text-[15px] font-semibold leading-snug text-slate-900 group-hover:underline">{l.title}</h3>
        <p className="truncate text-sm text-slate-500">{vehicleLine(l, t)}</p>
        <div className="mt-auto flex flex-wrap items-end justify-between gap-x-2 gap-y-1 pt-1">
          <PriceTag l={l} t={t} locale={locale} />
          {want && l.offer_count > 0 && (
            <span className="inline-flex items-center gap-1 text-xs font-semibold text-want-700">
              <MessageSquareText className="h-3.5 w-3.5" />
              {l.offer_count === 1 ? t.listing.oneOffer : format(t.listing.offers, { count: l.offer_count })}
            </span>
          )}
        </div>
        <div className="flex items-center gap-2 text-xs text-slate-500">
          {l.city && (
            <span className="inline-flex min-w-0 items-center gap-0.5 truncate">
              <MapPin className="h-3.5 w-3.5 shrink-0" />
              {cityLabel(l.city, locale)}
            </span>
          )}
          <span>·</span>
          <span className="shrink-0">{timeAgo(l.created_at, locale)}</span>
          {l.seller_is_business ? <BadgeCheck className="ml-auto h-4 w-4 shrink-0 text-sky-600" aria-label={t.listing.business} /> : null}
        </div>
      </div>
    </Link>
  );
}
