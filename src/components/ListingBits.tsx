import type { Dict, Locale } from "@/i18n/dictionaries";
import { formatEur } from "@/lib/format";
import type { Listing } from "@/lib/types";
import { VehicleIcon } from "./Icons";

export function KindBadge({ kind, t, size = "sm" }: { kind: Listing["kind"]; t: Dict; size?: "sm" | "md" }) {
  const want = kind === "WANTED";
  return (
    <span
      className={`inline-flex items-center rounded-md font-bold uppercase tracking-wide ${
        size === "md" ? "px-2.5 py-1 text-xs" : "px-2 py-0.5 text-[11px]"
      } ${want ? "bg-want-600 text-white" : "bg-sell-600 text-white"}`}
    >
      {want ? t.kind.WANTED : t.kind.FOR_SALE}
    </span>
  );
}

export function images(l: Pick<Listing, "images">): string[] {
  try {
    const v = JSON.parse(l.images);
    return Array.isArray(v) ? v.filter((x) => typeof x === "string") : [];
  } catch {
    return [];
  }
}

export function deliveryOf(l: Pick<Listing, "delivery">): string[] {
  try {
    const v = JSON.parse(l.delivery);
    return Array.isArray(v) ? v : [];
  } catch {
    return [];
  }
}

/** Photo if there is one, otherwise a tinted illustration of the vehicle type. */
export function ListingImage({ l, t, className = "", big = false }: { l: Listing; t: Dict; className?: string; big?: boolean }) {
  const img = images(l)[0];
  if (img) {
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={`/api/uploads/${img}`} alt={l.title} className={`h-full w-full object-cover ${className}`} loading="lazy" />;
  }
  const want = l.kind === "WANTED";
  return (
    <div
      className={`relative flex h-full w-full flex-col items-center justify-center gap-2 overflow-hidden ${
        want ? "bg-gradient-to-br from-want-50 to-want-100 text-want-600" : "bg-gradient-to-br from-slate-100 to-slate-200 text-slate-500"
      } ${className}`}
    >
      <svg className="absolute inset-0 h-full w-full opacity-[0.07]" aria-hidden>
        <defs>
          <pattern id={`p-${l.id}`} width="18" height="18" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
            <line x1="0" y1="0" x2="0" y2="18" stroke="currentColor" strokeWidth="6" />
          </pattern>
        </defs>
        <rect width="100%" height="100%" fill={`url(#p-${l.id})`} />
      </svg>
      <VehicleIcon vt={l.vehicle_type} className={big ? "relative h-20 w-20" : "relative h-12 w-12"} strokeWidth={1.4} />
      {l.part_category && (
        <span className={`relative rounded-full bg-surface/70 px-2.5 py-0.5 font-medium text-slate-600 ${big ? "text-sm" : "text-[11px]"}`}>
          {t.partCategories[l.part_category]}
        </span>
      )}
    </div>
  );
}

export function PriceTag({ l, t, locale, className = "" }: { l: Listing; t: Dict; locale: Locale; className?: string }) {
  if (l.kind === "WANTED") {
    return (
      <span className={className}>
        {l.budget_max != null ? (
          <>
            <span className="text-xs font-medium text-slate-500">{t.listing.budget} </span>
            <span className="font-bold text-want-700">{formatEur(l.budget_max, locale)}</span>
          </>
        ) : (
          <span className="text-sm font-medium text-slate-500">{t.listing.anyBudget}</span>
        )}
      </span>
    );
  }
  return (
    <span className={className}>
      {l.price != null ? (
        <span className="font-bold text-slate-900">{formatEur(l.price, locale)}</span>
      ) : (
        <span className="text-sm font-medium text-slate-500">{t.listing.noPrice}</span>
      )}
      {l.negotiable ? <span className="ml-1 text-xs font-medium text-slate-500">· {t.listing.negotiable}</span> : null}
    </span>
  );
}
