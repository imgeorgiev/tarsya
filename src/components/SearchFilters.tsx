"use client";

import { useEffect, useRef, useState } from "react";
import { SlidersHorizontal, X } from "lucide-react";
import { CITIES, CONDITIONS, PART_CATEGORIES } from "@/data/vehicles";
import { useI18n } from "@/i18n/client";
import { VehicleFilter } from "./VehicleFilter";

export type FilterValues = {
  q?: string;
  kind?: string;
  vt?: string;
  make?: string;
  model?: string;
  year?: string;
  cat?: string;
  cond?: string;
  city?: string;
  pmin?: string;
  pmax?: string;
  sort?: string;
  ign?: string;
};

const OPEN_EVENT = "tarsya:open-filters";

/** Mobile-only button that opens the filter drawer. */
export function FiltersButton({ activeCount }: { activeCount: number }) {
  const { t } = useI18n();
  return (
    <button type="button" onClick={() => window.dispatchEvent(new Event(OPEN_EVENT))} className="btn-ghost w-full py-2! text-sm sm:w-auto lg:hidden">
      <SlidersHorizontal className="h-4 w-4" />
      {t.search.filters}
      {activeCount > 0 && <span className="grid h-5 min-w-5 place-items-center rounded-full bg-ink px-1 text-xs text-on-ink">{activeCount}</span>}
    </button>
  );
}

/** Sidebar on desktop, slide-over drawer on mobile. */
export function SearchFilters({ values }: { values: FilterValues }) {
  const { t, locale } = useI18n();
  const [open, setOpen] = useState(false);
  const formRef = useRef<HTMLFormElement>(null);

  useEffect(() => {
    const h = () => setOpen(true);
    window.addEventListener(OPEN_EVENT, h);
    return () => window.removeEventListener(OPEN_EVENT, h);
  }, []);

  useEffect(() => {
    document.body.style.overflow = open ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [open]);

  // On desktop, apply select changes immediately.
  const autoSubmit = () => {
    if (!open) formRef.current?.requestSubmit();
  };

  return (
    <>

      <div
        className={`fixed inset-0 z-50 bg-black/70 transition-opacity lg:hidden ${open ? "opacity-100" : "pointer-events-none opacity-0"}`}
        onClick={() => setOpen(false)}
      />
      <aside
        className={`fixed inset-y-0 right-0 z-50 flex w-[88%] max-w-sm flex-col bg-surface shadow-2xl transition-transform lg:static lg:z-auto lg:w-auto lg:max-w-none lg:translate-x-0 lg:bg-transparent lg:shadow-none ${
          open ? "translate-x-0" : "translate-x-full"
        }`}
        aria-label={t.search.filters}
      >
        <div className="flex items-center justify-between border-b border-slate-200 px-4 py-3 lg:hidden">
          <h2 className="text-lg font-bold">{t.search.filters}</h2>
          <button type="button" onClick={() => setOpen(false)} className="rounded-lg p-2 hover:bg-slate-100" aria-label="Close">
            <X className="h-5 w-5" />
          </button>
        </div>
        <form
          ref={formRef}
          action="/search"
          className="flex-1 space-y-5 overflow-y-auto p-4 lg:card lg:overflow-visible lg:p-5"
          onChange={(e) => {
            const el = e.target as unknown as HTMLInputElement;
            if (el.tagName === "SELECT" || el.type === "radio") autoSubmit();
          }}
          onSubmit={() => setOpen(false)}
        >
          {values.q && <input type="hidden" name="q" value={values.q} />}
          {values.sort && <input type="hidden" name="sort" value={values.sort} />}
          {values.ign && <input type="hidden" name="ign" value={values.ign} />}

          <fieldset>
            <legend className="label">{t.search.kind}</legend>
            <div className="grid grid-cols-3 gap-1 rounded-lg bg-slate-100 p-1 text-sm font-semibold">
              {[
                { v: "", label: t.kind.ALL },
                { v: "FOR_SALE", label: t.kind.filterSale },
                { v: "WANTED", label: t.kind.filterWanted },
              ].map((o) => (
                <label key={o.v} className="cursor-pointer">
                  <input type="radio" name="kind" value={o.v} defaultChecked={(values.kind ?? "") === o.v} className="peer sr-only" />
                  <span className="flex h-full items-center justify-center rounded-md px-1 py-1.5 text-center text-[13px] leading-tight text-slate-600 peer-checked:bg-surface peer-checked:text-slate-900 peer-checked:shadow-sm">
                    {o.label}
                  </span>
                </label>
              ))}
            </div>
          </fieldset>

          <VehicleFilter key={`${values.vt}-${values.make}-${values.model}`} defaults={values} />

          <div>
            <label className="label" htmlFor="f-year">{t.search.year}</label>
            <input id="f-year" name="year" type="number" inputMode="numeric" min={1950} max={2030} placeholder="2006" defaultValue={values.year} className="input" />
          </div>

          <div>
            <label className="label" htmlFor="f-cat">{t.search.category}</label>
            <select id="f-cat" name="cat" defaultValue={values.cat ?? ""} className="input">
              <option value="">{t.search.anyCategory}</option>
              {PART_CATEGORIES.map((c) => (
                <option key={c} value={c}>{t.partCategories[c]}</option>
              ))}
            </select>
          </div>

          <div>
            <label className="label" htmlFor="f-cond">{t.search.condition}</label>
            <select id="f-cond" name="cond" defaultValue={values.cond ?? ""} className="input">
              <option value="">{t.search.anyCondition}</option>
              {CONDITIONS.filter((c) => c !== "ANY").map((c) => (
                <option key={c} value={c}>{t.conditions[c]}</option>
              ))}
            </select>
          </div>

          <div>
            <span className="label">{t.search.price}</span>
            <div className="grid grid-cols-2 gap-2">
              <input name="pmin" type="number" inputMode="numeric" min={0} placeholder={t.search.min} defaultValue={values.pmin} className="input" aria-label={t.search.min} />
              <input name="pmax" type="number" inputMode="numeric" min={0} placeholder={t.search.max} defaultValue={values.pmax} className="input" aria-label={t.search.max} />
            </div>
          </div>

          <div>
            <label className="label" htmlFor="f-city">{t.search.city}</label>
            <select id="f-city" name="city" defaultValue={values.city ?? ""} className="input">
              <option value="">{t.search.anyCity}</option>
              {CITIES.map((c) => (
                <option key={c.bg} value={c.bg}>{locale === "en" ? c.en : c.bg}</option>
              ))}
            </select>
          </div>

          <div className="sticky bottom-0 -mx-4 flex gap-2 border-t border-slate-200 bg-surface p-4 lg:static lg:mx-0 lg:border-0 lg:bg-transparent lg:p-0">
            <a href={values.q ? `/search?q=${encodeURIComponent(values.q)}` : "/search"} className="btn-ghost flex-1">
              {t.search.clear}
            </a>
            <button type="submit" className="btn-primary flex-[2] lg:flex-1">
              <span className="lg:hidden">{t.search.showResults}</span>
              <span className="hidden lg:inline">{t.search.apply}</span>
            </button>
          </div>
        </form>
      </aside>
    </>
  );
}
