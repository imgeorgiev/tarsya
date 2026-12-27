import { describe, expect, it } from "vitest";
import { keyOf, compactCode } from "./normalize";
import { parseQuery } from "./parseQuery";
import { rank, findMatches } from "./score";
import type { ListingWithSeller } from "@/lib/types";

describe("normalize", () => {
  it("maps Cyrillic, Latin and inflected forms to the same key", () => {
    expect(keyOf("фар")).toBe(keyOf("far"));
    expect(keyOf("фаровете")).toBe(keyOf("фар"));
    expect(keyOf("фарът")).toBe(keyOf("фар"));
    expect(keyOf("гуми")).toBe(keyOf("gumi"));
    expect(keyOf("алтернатор")).toBe(keyOf("alternator"));
    expect(keyOf("помпа")).toBe(keyOf("pompa"));
    expect(keyOf("кутия")).toBe(keyOf("kutiq"));
    expect(keyOf("части")).toBe(keyOf("4asti"));
    expect(keyOf("ксенон")).toBe(keyOf("xenon"));
  });
  it("compacts part numbers", () => {
    expect(compactCode("1K6-941-005")).toBe("1k6941005");
    expect(compactCode("НШ-32")).toBe("nsh32");
  });
});

describe("parseQuery", () => {
  it("understands a Bulgarian wanted query", () => {
    const p = parseQuery("търся ляв фар за голф 5 до 80 евро в софия");
    expect(p.kind).toBe("WANTED");
    expect(p.make).toBe("Volkswagen");
    expect(p.model).toBe("Golf");
    expect(p.gen).toBe("V");
    expect(p.yearFrom).toBe(2003);
    expect(p.priceMax).toBe(80);
    expect(p.city).toBe("София");
    expect(p.content.map((c) => c.token)).toEqual(["ляв", "фар"]);
  });
  it("understands shlyokavitsa and tractor makes", () => {
    const p = parseQuery("tarsya hidravlichna pompa mtz 82");
    expect(p.kind).toBe("WANTED");
    expect(p.make).toBe("Belarus (MTZ)");
    expect(p.model).toBe("82");
  });
  it("detects chassis codes alone", () => {
    const p = parseQuery("скоростна кутия е46 330d под 600 €");
    expect(p.make).toBe("BMW");
    expect(p.model).toBe("3 Series");
    expect(p.gen).toBe("E46");
    expect(p.priceMax).toBe(600);
  });
  it("treats 'до 2006' as a year, not a price", () => {
    const p = parseQuery("фар golf до 2006");
    expect(p.priceMax).toBeUndefined();
    expect(p.year).toBe(2006);
  });
  it("detects English queries and vehicle types", () => {
    const p = parseQuery("john deere alternator under 300 eur");
    expect(p.make).toBe("John Deere");
    expect(p.priceMax).toBe(300);
    expect(parseQuery("hydraulic pump tractor").vehicleType).toBe("TRACTOR");
  });
  it("extracts part numbers", () => {
    expect(parseQuery("1K6941005").codes).toEqual(["1k6941005"]);
  });
});

let id = 0;
function L(p: Partial<ListingWithSeller>): ListingWithSeller {
  id++;
  return {
    id, user_id: id, kind: "FOR_SALE", title: "", description: "", lang: "bg", vehicle_type: "CAR", make: null, model: null,
    year_from: null, year_to: null, engine: null, fuel: null, part_category: null, oem_number: null, condition: "USED",
    price: 100, budget_max: null, negotiable: 0, city: "Пловдив", delivery: "[]", images: "[]", status: "ACTIVE", views: 0,
    created_at: new Date().toISOString(), updated_at: `${id}`, seller_name: "x", seller_is_business: 0, seller_company: null, offer_count: 0,
    ...p,
  };
}

const pool = [
  L({ title: "Ляв фар VW Golf 5, халоген", make: "Volkswagen", model: "Golf", year_from: 2003, year_to: 2009, part_category: "LIGHTING", oem_number: "1K6941005", price: 65 }),
  L({ title: "Фар за Passat B6", make: "Volkswagen", model: "Passat", part_category: "LIGHTING", price: 70 }),
  L({ title: "Hydraulic pump for JCB 3CX", vehicle_type: "CONSTRUCTION", make: "JCB", model: "3CX", part_category: "HYDRAULICS", price: 1450 }),
  L({ title: "Хидравлична помпа НШ-32 за МТЗ 82", vehicle_type: "TRACTOR", make: "Belarus (MTZ)", model: "82", part_category: "HYDRAULICS", price: 185 }),
  L({ title: "Алтернатор John Deere 6610", vehicle_type: "TRACTOR", make: "John Deere", model: "6610", part_category: "ELECTRICAL", price: 220 }),
  L({ title: "Скоростна кутия BMW E46 330d", make: "BMW", model: "3 Series", year_from: 1998, year_to: 2006, part_category: "TRANSMISSION", price: 550 }),
  L({ kind: "WANTED", title: "Търся ляв фар за VW Golf 5", make: "Volkswagen", model: "Golf", year_from: 2003, year_to: 2009, part_category: "LIGHTING", price: null, budget_max: 80, user_id: 999 }),
];

const top = (q: string) => {
  const parsed = parseQuery(q);
  return rank(pool, parsed, {
    filters: { kind: parsed.kind, make: parsed.make, model: parsed.model, vehicleType: parsed.vehicleType, priceMax: parsed.priceMax },
  }).map((s) => s.listing.title);
};

describe("rank", () => {
  it("finds the Golf headlight in Bulgarian, English and Latin script", () => {
    expect(top("фар голф 5")[0]).toMatch(/Golf 5/);
    expect(top("golf headlight")[0]).toMatch(/Golf 5/);
    expect(top("lqv far golf")[0]).toMatch(/Golf 5/);
  });
  it("matches across languages (hydraulic pump <-> хидравлична помпа)", () => {
    const r = top("hydraulic pump mtz");
    expect(r[0]).toMatch(/МТЗ 82/);
    expect(top("хидравлична помпа jcb")[0]).toMatch(/JCB/);
  });
  it("tolerates typos", () => {
    expect(top("алтернатр джон дийр")[0]).toMatch(/John Deere/);
  });
  it("finds gearboxes by chassis code and budget", () => {
    expect(top("скоростна кутия е46 до 600")[0]).toMatch(/E46/);
    expect(top("gearbox e46 under 300 eur")).toHaveLength(0);
  });
  it("finds by part number", () => {
    expect(top("1k6-941-005")[0]).toMatch(/Golf 5/);
  });
  it("two-sided matching connects wanted and for-sale posts", () => {
    const wanted = pool[6];
    const m = findMatches(wanted, pool);
    expect(m[0].listing.title).toMatch(/Ляв фар VW Golf 5/);
    expect(m.find((x) => /Passat/.test(x.listing.title))).toBeUndefined();
    // and the other way round, even when the for-sale listing has a part number
    expect(findMatches(pool[0], pool)[0]?.listing.title).toMatch(/Търся ляв фар/);
  });
});
