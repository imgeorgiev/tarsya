// Turns a free-text query such as
//   "търся ляв фар за голф 5 до 80 евро в софия"
// into structure: kind=WANTED, make=Volkswagen, model=Golf, gen=V (2003-2009),
// priceMax=80, city=София, and content keys ["liav", "far"].
// Pure TypeScript so it also runs in the browser (used to pre-fill the post form).

import { CITIES, MAKES, type Generation, type Make, type Model, type VehicleType } from "@/data/vehicles";
import { cyrToLat, fold, keyOf, looksLikeCode, compactCode, tokenize } from "./normalize";

export type ParsedQuery = {
  raw: string;
  kind?: "WANTED" | "FOR_SALE";
  vehicleType?: VehicleType;
  make?: string;
  model?: string;
  gen?: string;
  year?: number;
  yearFrom?: number;
  yearTo?: number;
  priceMax?: number;
  priceMin?: number;
  city?: string; // Bulgarian city name
  codes: string[]; // compacted part numbers
  content: { token: string; key: string }[]; // words still to be matched as text
};

const WANTED_WORDS = ["търся", "търсим", "търси", "tarsya", "tarsia", "tursya", "tarsq", "wanted", "wtb", "need", "needed", "looking", "нужен", "нужна", "нужно", "нужни", "искам", "iskam", "трябва"];
const SALE_WORDS = ["продавам", "продава", "продаваме", "prodavam", "sale", "selling", "sell", "wts", "fs"];
const STOP_WORDS = [
  "за", "for", "the", "a", "an", "на", "в", "във", "и", "or", "with", "с", "със", "in", "от", "до", "ми", "me", "i", "my", "some", "any",
  "se", "za", "na", "ot", "do", "of", "to", "please", "моля", "spare", "един", "една", "едно", "one", "ли", "има", "някой", "someone", "anyone", "who", "has", "кой",
  "г", "год", "година", "year", "yr", "model", "модел", "kak", "and", "това", "this",
];
const TYPE_WORDS: Record<string, VehicleType> = {
  трактор: "TRACTOR", трактори: "TRACTOR", tractor: "TRACTOR", tractors: "TRACTOR",
  комбайн: "COMBINE", комбайни: "COMBINE", combine: "COMBINE", harvester: "COMBINE",
  багер: "CONSTRUCTION", багери: "CONSTRUCTION", excavator: "CONSTRUCTION", digger: "CONSTRUCTION", backhoe: "CONSTRUCTION", товарач: "CONSTRUCTION", loader: "CONSTRUCTION", telehandler: "CONSTRUCTION",
  камион: "TRUCK", камиони: "TRUCK", тир: "TRUCK", влекач: "TRUCK", truck: "TRUCK", trucks: "TRUCK", lorry: "TRUCK",
  бус: "VAN", бусове: "VAN", van: "VAN",
  мотоциклет: "MOTORCYCLE", motorcycle: "MOTORCYCLE", motorbike: "MOTORCYCLE",
};

const keySet = (words: string[]) => new Set(words.map(keyOf));
const WANTED_KEYS = keySet(WANTED_WORDS);
const SALE_KEYS = keySet(SALE_WORDS);
const STOP_KEYS = keySet(STOP_WORDS);
const TYPE_KEYS = new Map(Object.entries(TYPE_WORDS).map(([w, t]) => [keyOf(w), t]));

type Tok = { token: string; lat: string; key: string; used: boolean };

/** Latin form used for exact comparison of short aliases ("мф" == "mf"). */
const lat = (s: string) => cyrToLat(fold(s));

function tokEq(aliasTok: string, q: Tok): boolean {
  const a = lat(aliasTok);
  if (a === q.lat) return true;
  const k = keyOf(aliasTok);
  return k.length >= 3 && k === q.key;
}

/** Finds `alias` (possibly multi-word) in the unused tokens; returns start index. */
function findPhrase(toks: Tok[], alias: string): number {
  const parts = tokenize(alias);
  if (!parts.length) return -1;
  outer: for (let i = 0; i + parts.length <= toks.length; i++) {
    for (let j = 0; j < parts.length; j++) {
      const t = toks[i + j];
      if (t.used || !tokEq(parts[j], t)) continue outer;
    }
    return i;
  }
  return -1;
}

function consume(toks: Tok[], start: number, alias: string) {
  const n = tokenize(alias).length;
  for (let j = 0; j < n; j++) toks[start + j].used = true;
}

function sortedAliases<T>(items: T[], aliasesOf: (x: T) => string[]): { item: T; alias: string }[] {
  const out: { item: T; alias: string }[] = [];
  for (const item of items) for (const alias of aliasesOf(item)) out.push({ item, alias });
  // longer phrases first so "john deere" wins over "deere"
  return out.sort((a, b) => tokenize(b.alias).length - tokenize(a.alias).length || b.alias.length - a.alias.length);
}

const MAKE_ALIASES = sortedAliases(MAKES, (m) => [m.name, ...m.aliases]);
const CITY_ALIASES = sortedAliases(CITIES, (c) => [c.bg, c.en, ...c.aliases]);

function matchGen(toks: Tok[], model: Model, after: number): Generation | undefined {
  for (const gen of model.gens ?? []) {
    for (const alias of gen.aliases) {
      const at = findPhrase(toks, alias);
      // numeric gen aliases ("5" in "golf 5") must directly follow the model name
      if (at >= 0 && (at === after || (alias.length > 1 && !/^\d+$/.test(alias)))) {
        consume(toks, at, alias);
        return gen;
      }
    }
  }
  return undefined;
}

function parsePriceNumber(s: string): number {
  return Number(s.replace(/[\s.,](?=\d{3}\b)/g, "").replace(",", "."));
}

const CUR = String.raw`(€|eur(?:o|a|os)?|евро|evro)`;
const isYear = (n: number) => n >= 1950 && n <= 2035;
export const MULTIPART_CODE = /[\p{L}\p{N}]+(?:[-./][\p{L}\p{N}]+)+/gu;
/** A compacted code worth matching exactly: 5+ chars with a digit, and a letter or 6+ chars. */
export const isCode = (c: string) => c.length >= 5 && /\d/.test(c) && (/[a-z]/.test(c) || c.length >= 6);

export function parseQuery(input: string): ParsedQuery {
  const out: ParsedQuery = { raw: input, codes: [], content: [] };
  let text = fold(input);

  // --- multi-part codes: "1K6-941-005", "531/03205", "НШ-32" ---------------
  text = text.replace(MULTIPART_CODE, (m) => {
    const c = compactCode(m);
    if (isCode(c)) out.codes.push(c);
    return m.replace(/[-./]/g, " ");
  });

  // --- prices -------------------------------------------------------------
  text = text.replace(
    new RegExp(String.raw`(?:до|под|макс(?:имум)?|max|under|below|up to|upto|budget|бюджет|<|do|pod)\s*(\d[\d\s.,]*\d|\d)\s*${CUR}?`, "giu"),
    (m, num: string, cur?: string) => {
      const n = parsePriceNumber(num);
      if (!cur && isYear(n)) return m; // "до 2006" is a year, not a price
      out.priceMax = n;
      return " ";
    },
  );
  text = text.replace(
    new RegExp(String.raw`(?:над|от|over|above|from|min|nad|ot)\s*(\d[\d\s.,]*\d|\d)\s*${CUR}`, "giu"),
    (_m, num: string) => {
      out.priceMin = parsePriceNumber(num);
      return " ";
    },
  );
  text = text.replace(new RegExp(String.raw`(\d[\d.,]*)\s*${CUR}`, "giu"), (_m, num: string) => {
    if (out.priceMax === undefined) out.priceMax = parsePriceNumber(num);
    return " ";
  });

  // --- years --------------------------------------------------------------
  text = text.replace(/\b(19[5-9]\d|20[0-3]\d)\s*[-–]\s*(19[5-9]\d|20[0-3]\d)\s*(?:г\.?|год\.?)?/gu, (_m, a: string, b: string) => {
    out.yearFrom = Number(a);
    out.yearTo = Number(b);
    return " ";
  });
  text = text.replace(/(?<![\p{L}\p{N}])(19[5-9]\d|20[0-3]\d)(?:\s*(?:г\.?|год\.?|година))?(?![\p{L}\p{N}])/gu, (_m, y: string) => {
    if (out.year === undefined) out.year = Number(y);
    return " ";
  });

  const toks: Tok[] = tokenize(text).map((token) => ({ token, lat: lat(token), key: keyOf(token), used: false }));

  // --- kind ---------------------------------------------------------------
  for (const t of toks) {
    if (WANTED_KEYS.has(t.key) || WANTED_KEYS.has(t.lat)) {
      out.kind ??= "WANTED";
      t.used = true;
    } else if (SALE_KEYS.has(t.key) || SALE_KEYS.has(t.lat)) {
      out.kind ??= "FOR_SALE";
      t.used = true;
    }
  }

  // --- city ---------------------------------------------------------------
  for (const { item, alias } of CITY_ALIASES) {
    const at = findPhrase(toks, alias);
    if (at >= 0) {
      out.city = item.bg;
      consume(toks, at, alias);
      break;
    }
  }

  // --- make / model / generation -------------------------------------------
  let make: Make | undefined;
  let makeEnd = -1;
  for (const { item, alias } of MAKE_ALIASES) {
    const at = findPhrase(toks, alias);
    if (at >= 0) {
      make = item;
      consume(toks, at, alias);
      makeEnd = at + tokenize(alias).length;
      break;
    }
  }

  let model: Model | undefined;
  let modelEnd = -1;
  const tryModels = (candidates: { make: Make; model: Model }[], requireDistinctive: boolean) => {
    const list = sortedAliases(candidates, (c) => [c.model.name, ...(c.model.aliases ?? [])]);
    for (const { item, alias } of list) {
      if (requireDistinctive && !item.model.distinctive) continue;
      // numeric model aliases ("82" for MTZ) only count right after the make
      if (/^\d+$/.test(alias) && !requireDistinctive) {
        const at = findPhrase(toks, alias);
        if (at < 0 || (at !== makeEnd && Math.abs(at - makeEnd) > 1)) continue;
      }
      const at = findPhrase(toks, alias);
      if (at >= 0) {
        make = item.make;
        model = item.model;
        consume(toks, at, alias);
        modelEnd = at + tokenize(alias).length;
        return true;
      }
    }
    return false;
  };

  if (make) {
    tryModels(make.models.map((m) => ({ make: make!, model: m })), false);
  } else {
    tryModels(MAKES.flatMap((mk) => mk.models.map((m) => ({ make: mk, model: m }))), true);
  }

  let gen: Generation | undefined;
  if (model) gen = matchGen(toks, model, modelEnd);
  if (!gen) {
    // standalone chassis codes such as "e46" or "w211"
    const pool = make ? [make] : MAKES;
    search: for (const mk of pool) {
      for (const md of mk.models) {
        if (model && md !== model) continue;
        for (const gn of md.gens ?? []) {
          if (!gn.standalone) continue;
          for (const alias of gn.aliases) {
            const at = findPhrase(toks, alias);
            if (at >= 0) {
              make = mk;
              model = md;
              gen = gn;
              consume(toks, at, alias);
              break search;
            }
          }
        }
      }
    }
  }

  if (make) out.make = make.name;
  if (model) out.model = model.name;
  if (gen) {
    out.gen = gen.name;
    if (out.yearFrom === undefined && out.year === undefined) {
      out.yearFrom = gen.from;
      out.yearTo = gen.to;
    }
  }

  // --- vehicle type -------------------------------------------------------
  for (const t of toks) {
    if (t.used) continue;
    const vt = TYPE_KEYS.get(t.key);
    if (vt) {
      out.vehicleType ??= vt;
      t.used = true;
    }
  }

  // --- part numbers and remaining content ---------------------------------
  for (const t of toks) {
    if (t.used) continue;
    if (looksLikeCode(t.token)) {
      out.codes.push(compactCode(t.token));
      continue;
    }
    if (STOP_KEYS.has(t.key) || STOP_KEYS.has(t.lat)) continue;
    if (/^\d{1,2}$/.test(t.token)) continue; // stray small numbers carry no meaning
    out.content.push({ token: t.token, key: t.key });
  }
  return out;
}

export function hasStructure(p: ParsedQuery): boolean {
  return !!(p.kind || p.vehicleType || p.make || p.model || p.year || p.yearFrom || p.priceMax || p.priceMin || p.city);
}
