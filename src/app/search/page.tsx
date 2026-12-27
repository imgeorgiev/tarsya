import Link from "next/link";
import type { Metadata } from "next";
import { PencilLine, Search, SearchX, Sparkles, X } from "lucide-react";
import { getDict } from "@/i18n/server";
import { format, type Dict, type Locale } from "@/i18n/dictionaries";
import { cityLabel } from "@/data/vehicles";
import { formatEur, yearRange } from "@/lib/format";
import { search, type ChipKey, type SearchParams } from "@/lib/search";
import type { ParsedQuery } from "@/lib/search/parseQuery";
import { ListingCard } from "@/components/ListingCard";
import { FiltersButton, SearchFilters, type FilterValues } from "@/components/SearchFilters";
import { SortSelect } from "@/components/SortSelect";

export async function generateMetadata({ searchParams }: PageProps<"/search">): Promise<Metadata> {
  const { t } = await getDict();
  const q = (await searchParams).q;
  return { title: typeof q === "string" && q ? `${q}` : t.search.title };
}

function chipLabel(key: ChipKey, p: ParsedQuery, t: Dict, locale: Locale): string {
  switch (key) {
    case "kind":
      return `${t.search.chipKind}: ${p.kind === "WANTED" ? t.kind.filterSale : t.kind.filterWanted}`;
    case "vt":
      return t.vehicleTypes[p.vehicleType!];
    case "make":
      return p.make!;
    case "model":
      return [p.model, p.gen].filter(Boolean).join(" ");
    case "year":
      return `${t.search.chipFits}: ${p.year ?? yearRange(p.yearFrom ?? null, p.yearTo ?? null)}`;
    case "price":
      return format(t.search.chipPriceMax, { price: formatEur(p.priceMax!, locale) });
    case "pmin":
      return format(t.search.chipPriceMin, { price: formatEur(p.priceMin!, locale) });
    case "city":
      return cityLabel(p.city, locale);
    case "code":
      return `${t.search.chipCode}: ${p.codes.join(", ").toUpperCase()}`;
  }
}

function href(sp: Record<string, string | undefined>, changes: Record<string, string | undefined>) {
  const next = new URLSearchParams();
  for (const [k, v] of Object.entries({ ...sp, ...changes })) if (v) next.set(k, v);
  const s = next.toString();
  return s ? `/search?${s}` : "/search";
}

export default async function SearchPage({ searchParams }: PageProps<"/search">) {
  const { t, locale } = await getDict();
  const raw = (await searchParams) as SearchParams;
  const sp: Record<string, string | undefined> = {};
  for (const [k, v] of Object.entries(raw)) sp[k] = Array.isArray(v) ? v[0] : v || undefined;

  const res = search(raw);
  const values: FilterValues = sp;
  const activeCount = ["kind", "vt", "make", "model", "year", "cat", "cond", "city", "pmin", "pmax"].filter((k) => sp[k]).length;
  const n = res.results.length;

  const kindTabs = [
    { v: undefined, label: t.kind.ALL },
    { v: "FOR_SALE", label: t.kind.filterSale },
    { v: "WANTED", label: t.kind.filterWanted },
  ];

  return (
    <div className="space-y-4">
      <form action="/search" className="flex gap-2">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-5 w-5 -translate-y-1/2 text-slate-400" />
          <input name="q" defaultValue={res.q} placeholder={t.home.searchPlaceholder} className="input py-3! pl-11 text-base" aria-label={t.nav.search} />
        </div>
        {Object.entries(sp)
          .filter(([k, v]) => v && !["q", "ign"].includes(k))
          .map(([k, v]) => (
            <input key={k} type="hidden" name={k} value={v} />
          ))}
        <button className="btn-primary px-5">{t.home.searchButton}</button>
      </form>

      <div className="flex items-center gap-1 border-b border-slate-200">
        {kindTabs.map((tab) => {
          const active = res.kind === tab.v;
          return (
            <Link
              key={tab.label}
              href={href(sp, { kind: tab.v, ign: tab.v ? sp.ign : [sp.ign, "kind"].filter(Boolean).join(",") })}
              className={`-mb-px border-b-2 px-3 py-2 text-sm font-semibold transition ${
                active ? (tab.v === "WANTED" ? "border-want-600 text-want-700" : "border-ink text-ink") : "border-transparent text-slate-500 hover:text-slate-800"
              }`}
            >
              {tab.label}
            </Link>
          );
        })}
      </div>

      {res.chips.length > 0 && (
        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-1 text-sm font-medium text-slate-500">
            <Sparkles className="h-4 w-4 text-want-600" />
            {t.search.understood}
          </span>
          {res.chips.map((c) => (
            <Link
              key={c}
              href={href(sp, { ign: [...res.ignored, c, ...(c === "make" ? ["model"] : [])].join(",") })}
              className="chip border-want-200 bg-want-50 text-want-700 hover:bg-want-100"
              title={t.search.removeChip}
            >
              {chipLabel(c, res.parsed, t, locale)}
              <X className="h-3.5 w-3.5" />
            </Link>
          ))}
        </div>
      )}

      {res.relaxed && <p className="rounded-lg bg-amber-50 px-3 py-2 text-sm text-amber-800">{t.search.relaxed}</p>}

      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between sm:gap-3">
        <p className="whitespace-nowrap text-sm font-medium text-slate-600">{n === 1 ? t.search.oneResult : format(t.search.results, { count: n })}</p>
        <div className="grid grid-cols-2 gap-2 sm:flex sm:items-center lg:block">
          <SortSelect value={res.sort} />
          <FiltersButton activeCount={activeCount} />
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-[280px_1fr]">
        <div>
          <SearchFilters values={values} />
        </div>
        <div className="min-w-0">
          {n === 0 ? (
            <div className="card flex flex-col items-center px-6 py-14 text-center">
              <SearchX className="h-12 w-12 text-slate-300" />
              <h2 className="mt-4 text-lg font-bold">{t.search.noResults}</h2>
              <p className="mt-1 max-w-md text-sm text-slate-500">{t.search.noResultsSub}</p>
              <Link href={`/post?kind=WANTED${res.q ? `&q=${encodeURIComponent(res.q)}` : ""}`} className="btn-want mt-6">
                <PencilLine className="h-4 w-4" />
                {t.search.postWanted}
              </Link>
            </div>
          ) : (
            <div className="grid gap-3 sm:grid-cols-2 sm:gap-4 xl:grid-cols-3">
              {res.results.map((l) => (
                <ListingCard key={l.id} l={l} t={t} locale={locale} />
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
