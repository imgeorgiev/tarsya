import "server-only";
import { activeListings } from "@/lib/repo";
import type { ListingWithSeller } from "@/lib/types";
import { parseQuery, type ParsedQuery } from "./parseQuery";
import { rank, type Filters } from "./score";

export type SearchParams = Record<string, string | string[] | undefined>;

export type ChipKey = "kind" | "vt" | "make" | "model" | "year" | "price" | "pmin" | "city" | "code";

export type SearchResult = {
  q: string;
  parsed: ParsedQuery;
  chips: ChipKey[];
  results: ListingWithSeller[];
  relaxed: boolean;
  sort: "relevance" | "newest" | "price_asc" | "price_desc";
  explicit: Filters;
  ignored: string[];
  kind?: "WANTED" | "FOR_SALE"; // effective listing-type filter
};

const str = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v)?.trim() || undefined;
const num = (v: string | string[] | undefined) => {
  const s = str(v);
  if (!s) return undefined;
  const n = Number(s.replace(",", "."));
  return Number.isFinite(n) ? n : undefined;
};

export function explicitFilters(sp: SearchParams): Filters {
  const kind = str(sp.kind);
  return {
    kind: kind === "WANTED" || kind === "FOR_SALE" ? kind : undefined,
    vehicleType: str(sp.vt),
    make: str(sp.make),
    model: str(sp.model),
    year: num(sp.year),
    category: str(sp.cat),
    condition: str(sp.cond),
    city: str(sp.city),
    priceMin: num(sp.pmin),
    priceMax: num(sp.pmax),
  };
}

export function search(sp: SearchParams): SearchResult {
  const q = str(sp.q) ?? "";
  const ignored = (str(sp.ign) ?? "").split(",").filter(Boolean);
  const explicit = explicitFilters(sp);
  const parsed = parseQuery(q);

  // drop detections the user dismissed, or that an explicit filter overrides
  const ign = (k: string) => ignored.includes(k);
  if (ign("kind") || explicit.kind) delete parsed.kind;
  if (ign("vt") || explicit.vehicleType) delete parsed.vehicleType;
  if (ign("make") || explicit.make) {
    delete parsed.make;
    delete parsed.model;
  }
  if (ign("model") || explicit.model) delete parsed.model;
  if (!parsed.model && parsed.gen) {
    delete parsed.gen;
    if (!parsed.year) {
      delete parsed.yearFrom;
      delete parsed.yearTo;
    }
  }
  if (ign("year") || explicit.year) {
    delete parsed.year;
    delete parsed.yearFrom;
    delete parsed.yearTo;
    delete parsed.gen;
  }
  if (ign("price") || explicit.priceMax != null) delete parsed.priceMax;
  if (ign("pmin") || explicit.priceMin != null) delete parsed.priceMin;
  if (ign("city") || explicit.city) delete parsed.city;
  if (ign("code")) parsed.codes = [];

  const chips: ChipKey[] = [];
  if (parsed.kind) chips.push("kind");
  if (parsed.vehicleType) chips.push("vt");
  if (parsed.make) chips.push("make");
  if (parsed.model) chips.push("model");
  if (parsed.year || parsed.yearFrom) chips.push("year");
  if (parsed.priceMax != null) chips.push("price");
  if (parsed.priceMin != null) chips.push("pmin");
  if (parsed.city) chips.push("city");
  if (parsed.codes.length) chips.push("code");

  // "търся X" means the user wants to buy X, so they want FOR_SALE listings (and vice versa)
  const intentKind = parsed.kind === "WANTED" ? "FOR_SALE" : parsed.kind === "FOR_SALE" ? "WANTED" : undefined;
  const filters: Filters = {
    ...explicit,
    kind: explicit.kind ?? intentKind,
    vehicleType: explicit.vehicleType ?? parsed.vehicleType,
    make: explicit.make ?? parsed.make,
    model: explicit.model ?? parsed.model,
    priceMax: explicit.priceMax ?? parsed.priceMax,
    priceMin: explicit.priceMin ?? parsed.priceMin,
  };

  const scoringQuery: ParsedQuery = {
    ...parsed,
    make: filters.make,
    model: filters.model,
    year: parsed.year ?? explicit.year,
    city: parsed.city ?? explicit.city,
  };

  const sortParam = str(sp.sort);
  const sort =
    sortParam === "newest" || sortParam === "price_asc" || sortParam === "price_desc" || sortParam === "relevance"
      ? sortParam
      : q
        ? "relevance"
        : "newest";

  const pool = activeListings();
  let scored = rank(pool, scoringQuery, { filters, sort });
  let relaxed = false;
  const hasPrice = filters.priceMax != null || filters.priceMin != null;
  if (scored.length === 0 && chips.length > 0 && !hasPrice && scoringQuery.content.length > 0) {
    // the parser may have been too strict – retry with only explicit filters
    // keep the listing type; drop make/model/type guesses, but require every word to match
    const looseFilters: Filters = { ...explicit, kind: filters.kind };
    const loose = rank(pool, scoringQuery, { filters: looseFilters, sort, strict: true });
    if (loose.length) {
      scored = loose;
      relaxed = true;
    }
  }

  return { q, parsed, chips, results: scored.map((s) => s.listing), relaxed, sort, explicit, ignored, kind: filters.kind };
}
