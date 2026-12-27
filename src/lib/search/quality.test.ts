// End-to-end search quality on the seeded demo data.
import { describe, expect, it } from "vitest";
import { search } from "./index";

const titles = (q: string, extra: Record<string, string> = {}) => search({ q, ...extra }).results.map((l) => l.title);

const CASES: [string, RegExp, number][] = [
  // query, expected title, must appear within top N
  ["голф 5 фар", /Ляв фар VW Golf 5, халоген/, 2],
  ["golf headlight", /Ляв фар VW Golf 5, халоген/, 2],
  ["lqv far golf", /Ляв фар VW Golf 5, халоген/, 2],
  ["tarsya pompa mtz", /Хидравлична помпа НШ-32/, 1],
  ["hydraulic pump mtz 82", /Хидравлична помпа НШ-32/, 1],
  ["john deere alternator", /Алтернатор за John Deere 6610/, 1],
  ["генератор джон дийр", /Алтернатор за John Deere 6610/, 1],
  ["скоростна кутия е46 до 600", /Скоростна кутия BMW E46/, 1],
  ["e46 gearbox", /Скоростна кутия BMW E46/, 2],
  ["хидравлична помпа jcb", /Hydraulic pump for JCB/, 1],
  ["зимни гуми 205/55 r16", /Зимни гуми 205\/55/, 1],
  ["winter tyres 16", /Зимни гуми 205\/55/, 1],
  ["турбина скания", /turbo for Scania/, 1],
  ["1K6941005", /Ляв фар VW Golf 5, халоген/, 1],
  ["дюзи джон дийр", /дюзи за Джон Дийр 6610/, 1],
  ["kabina zetor", /кабина за трактор Зетор/, 1],
  ["филтри td5", /филтри за New Holland TD5/, 1],
  ["sprinter brake discs", /Mercedes Sprinter 906/, 1],
  ["фар даф", /Десен фар за DAF XF105/, 1],
  ["продавам скоростна кутия е46", /Търся скоростна кутия за BMW E46/, 1],
  ["феродо масей фъргюсън", /Съединител .* Massey Ferguson/, 1],
  ["bucket teeth", /Bucket teeth for JCB/, 1],
  ["хедер клаас", /Claas/, 2],
  ["огледало w203", /Огледало дясно Mercedes C-Class W203/, 1],
];

describe("search quality on demo data", () => {
  for (const [q, re, n] of CASES) {
    it(`"${q}" → ${re}`, () => {
      const top = titles(q).slice(0, n);
      expect(top.some((t) => re.test(t)), `top ${n}: ${JSON.stringify(titles(q).slice(0, 5))}`).toBe(true);
    });
  }

  it("budget filter excludes expensive parts", () => {
    expect(titles("скоростна кутия е46 до 300 евро", { kind: "FOR_SALE" })).toHaveLength(0);
  });

  it("vehicle type browsing lists tractors only", () => {
    const r = search({ vt: "TRACTOR" }).results;
    expect(r.length).toBeGreaterThan(5);
    expect(r.every((l) => l.vehicle_type === "TRACTOR")).toBe(true);
  });
});
