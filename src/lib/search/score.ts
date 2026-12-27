// Ranking: filters + weighted, typo-tolerant, bilingual text matching.
// Also powers two-sided matching (wanted <-> for sale) on listing pages.

import { findMake, findModel, PART_CATEGORIES } from "@/data/vehicles";
import type { ListingWithSeller } from "@/lib/types";
import { compactCode, editDistance, keyOf, keys, tokenize } from "./normalize";
import { conceptsIn, conceptsOfKey } from "./synonyms";
import { isCode, MULTIPART_CODE, type ParsedQuery } from "./parseQuery";
import { bg as bgDict, en as enDict } from "@/i18n/dictionaries";

export type Filters = {
  kind?: "WANTED" | "FOR_SALE";
  vehicleType?: string;
  make?: string;
  model?: string;
  year?: number;
  category?: string;
  condition?: string;
  city?: string;
  priceMin?: number;
  priceMax?: number;
  excludeUserId?: number;
  excludeId?: number;
};

type Field = { keys: string[]; concepts: Set<string>; weight: number };

type Doc = {
  listing: ListingWithSeller;
  fields: Field[];
  codes: string[];
};

const docCache = new Map<string, Doc>();

function field(text: string, weight: number): Field {
  const ks = keys(text);
  return { keys: ks, concepts: conceptsIn(ks), weight };
}

export function indexListing(l: ListingWithSeller): Doc {
  const cacheKey = `${l.id}:${l.updated_at}`;
  const hit = docCache.get(cacheKey);
  if (hit) return { ...hit, listing: l };

  const make = findMake(l.make);
  const model = findModel(l.make, l.model);
  const makeText = [l.make, ...(make?.aliases ?? []), l.model, ...(model?.aliases ?? [])].filter(Boolean).join(" ");
  const cat = l.part_category && (PART_CATEGORIES as readonly string[]).includes(l.part_category)
    ? `${bgDict.partCategories[l.part_category]} ${enDict.partCategories[l.part_category]}`
    : "";

  const codes = new Set<string>();
  if (l.oem_number) for (const part of l.oem_number.split(/[,;/]+/)) codes.add(compactCode(part));
  const text = `${l.title} ${l.description}`;
  for (const m of text.match(MULTIPART_CODE) ?? []) {
    const c = compactCode(m);
    if (isCode(c)) codes.add(c);
  }
  for (const t of tokenize(text)) {
    const c = compactCode(t);
    if (isCode(c)) codes.add(c);
  }

  const doc: Doc = {
    listing: l,
    fields: [
      field(l.title, 3),
      field(makeText, 2),
      field(`${cat} ${l.engine ?? ""}`, 1.5),
      field(l.description, 1),
    ],
    codes: [...codes].filter(Boolean),
  };
  docCache.set(cacheKey, doc);
  return doc;
}

/** How well one query key matches one field (0..1). */
function matchKey(qKey: string, qConcepts: string[], f: Field): number {
  let best = 0;
  for (const c of qConcepts) if (f.concepts.has(c)) best = 0.9;
  for (const dk of f.keys) {
    if (dk === qKey) return 1;
    if (best < 0.75 && qKey.length >= 4 && dk.length >= 4 && (dk.startsWith(qKey) || qKey.startsWith(dk))) best = 0.75;
    if (best < 0.6 && qKey.length >= 5 && editDistance(qKey, dk, 1) <= 1) best = 0.6;
    if (best < 0.5 && qKey.length >= 8 && editDistance(qKey, dk, 2) <= 2) best = 0.5;
  }
  return best;
}

const priceOf = (l: ListingWithSeller) => l.price ?? l.budget_max;

function overlaps(aFrom?: number | null, aTo?: number | null, bFrom?: number | null, bTo?: number | null) {
  const a1 = aFrom ?? aTo, a2 = aTo ?? aFrom, b1 = bFrom ?? bTo, b2 = bTo ?? bFrom;
  if (a1 == null || b1 == null) return null; // unknown
  return a1 <= (b2 as number) && b1 <= (a2 as number);
}

export function passesFilters(l: ListingWithSeller, f: Filters): boolean {
  if (l.status !== "ACTIVE") return false;
  if (f.excludeId && l.id === f.excludeId) return false;
  if (f.excludeUserId && l.user_id === f.excludeUserId) return false;
  if (f.kind && l.kind !== f.kind) return false;
  if (f.vehicleType && l.vehicle_type && l.vehicle_type !== f.vehicleType) return false;
  if (f.vehicleType && !l.vehicle_type && !f.make) return false;
  if (f.make && l.make && l.make !== f.make) return false;
  if (f.make && !l.make && f.model) return false;
  if (f.model && l.model && l.model !== f.model) return false;
  if (f.category && l.part_category !== f.category) return false;
  if (f.condition && f.condition !== "ANY" && l.condition && l.condition !== "ANY" && l.condition !== f.condition) return false;
  if (f.city && l.city !== f.city) return false;
  const p = priceOf(l);
  if (f.priceMax != null && p != null && p > f.priceMax) return false;
  if (f.priceMin != null && p != null && p < f.priceMin) return false;
  if (f.year && overlaps(f.year, f.year, l.year_from, l.year_to) === false) return false;
  return true;
}

export type Scored = { listing: ListingWithSeller; score: number; matched: number };

export function scoreListing(doc: Doc, q: ParsedQuery, now = Date.now(), strict = false): Scored | null {
  const l = doc.listing;
  let score = 0;
  let matched = 0;

  // text
  const qKeys = q.content.map((c) => c.key);
  const phraseConcepts = conceptsIn(qKeys);
  for (const { key } of q.content) {
    const qc = conceptsOfKey(key);
    let best = 0;
    for (const f of doc.fields) best = Math.max(best, matchKey(key, qc, f) * f.weight);
    if (best > 0) matched++;
    score += best;
  }
  // multi-word concepts present in the query ("скоростна кутия") earn a bonus
  for (const c of phraseConcepts) {
    if (conceptsOfKey(c).length) continue;
    if (doc.fields.some((f) => f.concepts.has(c))) score += 1.5;
  }

  // part numbers
  let codeHit = false;
  for (const code of q.codes) {
    if (doc.codes.includes(code)) {
      score += 25;
      codeHit = true;
    } else if (code.length >= 6 && doc.codes.some((d) => d.startsWith(code) || code.startsWith(d))) {
      score += 12;
      codeHit = true;
    }
  }

  const n = q.content.length;
  if (n > 0 || q.codes.length > 0) {
    const needed = strict || n <= 1 ? n : Math.ceil(n * 0.5);
    if (!codeHit && (matched === 0 || matched < needed)) return null;
  }

  // structure
  if (q.model && l.model === q.model) score += 4;
  else if (q.make && l.make === q.make) score += 2;
  const yFrom = q.yearFrom ?? q.year, yTo = q.yearTo ?? q.year;
  const fit = overlaps(yFrom, yTo, l.year_from, l.year_to);
  if (fit === true) score += 2;
  if (fit === false) score -= 2;
  if (q.city && l.city === q.city) score += 1.5;

  // most searchers want to buy: when the type isn't fixed, items for sale win ties
  if (!q.kind && l.kind === "FOR_SALE") score += 1;

  // freshness
  const ageDays = (now - new Date(l.created_at).getTime()) / 86_400_000;
  score += Math.exp(-Math.max(0, ageDays) / 30);

  return { listing: l, score, matched };
}

export type SearchOptions = {
  filters: Filters;
  sort?: "relevance" | "newest" | "price_asc" | "price_desc";
  strict?: boolean; // every query word must match
};

export function rank(listings: ListingWithSeller[], q: ParsedQuery, opts: SearchOptions): Scored[] {
  const now = Date.now();
  const results: Scored[] = [];
  for (const l of listings) {
    if (!passesFilters(l, opts.filters)) continue;
    const s = scoreListing(indexListing(l), q, now, opts.strict);
    if (s) results.push(s);
  }
  const sort = opts.sort ?? "relevance";
  const time = (s: Scored) => new Date(s.listing.created_at).getTime();
  results.sort((a, b) => {
    if (sort === "newest") return time(b) - time(a);
    if (sort === "price_asc") return (priceOf(a.listing) ?? Infinity) - (priceOf(b.listing) ?? Infinity);
    if (sort === "price_desc") return (priceOf(b.listing) ?? -1) - (priceOf(a.listing) ?? -1);
    return b.score - a.score || time(b) - time(a);
  });
  return results;
}

/** Listings on the other side of the market that fit this one. */
export function findMatches(target: ListingWithSeller, pool: ListingWithSeller[], limit = 6): Scored[] {
  const makeAliasKeys = new Set(
    [target.make, ...(findMake(target.make)?.aliases ?? []), target.model, ...(findModel(target.make, target.model)?.aliases ?? [])]
      .filter(Boolean)
      .flatMap((s) => keys(s as string)),
  );
  const titleKeys = keys(target.title);
  const content = tokenize(target.title)
    .map((token) => ({ token, key: keyOf(token) }))
    .filter((c) => c.key.length >= 3 && !makeAliasKeys.has(c.key) && !/^\d+$/.test(c.token))
    .filter((c) => !["tars", "prodavam", "wanted", "sale"].includes(c.key));
  const titleConcepts = conceptsIn(titleKeys);

  const q: ParsedQuery = {
    raw: target.title,
    codes: target.oem_number ? target.oem_number.split(/[,;/]+/).map(compactCode).filter((c) => c.length >= 5) : [],
    content: [],
    make: target.make ?? undefined,
    model: target.model ?? undefined,
    yearFrom: target.year_from ?? undefined,
    yearTo: target.year_to ?? undefined,
    city: target.city ?? undefined,
  };

  const filters: Filters = {
    kind: target.kind === "WANTED" ? "FOR_SALE" : "WANTED",
    vehicleType: target.vehicle_type ?? undefined,
    make: target.make ?? undefined,
    model: target.model ?? undefined,
    excludeUserId: target.user_id,
  };

  const out: Scored[] = [];
  for (const l of pool) {
    if (!passesFilters(l, filters)) continue;
    const doc = indexListing(l);
    let text = 0;
    let hits = 0;
    for (const c of content) {
      const qc = conceptsOfKey(c.key);
      let best = 0;
      for (const f of doc.fields.slice(0, 3)) best = Math.max(best, matchKey(c.key, qc, f) * f.weight);
      if (best > 0) hits++;
      text += best;
    }
    for (const c of titleConcepts) if (doc.fields[0].concepts.has(c) || doc.fields[2].concepts.has(c)) text += 0.5;
    const sameCat = !!target.part_category && target.part_category === l.part_category;
    const codeHit = q.codes.some((c) => doc.codes.includes(c));
    if (!codeHit && hits === 0 && !(sameCat && target.model && l.model === target.model)) continue;
    const s = scoreListing(doc, { ...q, content: [], codes: [] });
    if (!s) continue;
    s.score += text + (sameCat ? 2 : 0) + (codeHit ? 20 : 0);
    if (s.score < 4) continue;
    out.push(s);
  }
  return out.sort((a, b) => b.score - a.score).slice(0, limit);
}
