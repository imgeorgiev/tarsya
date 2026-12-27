"use client";

import { useActionState, useMemo, useState } from "react";
import { Camera, PencilLine, Sparkles, Tag, Wand2, X } from "lucide-react";
import { saveListing, type FormState } from "@/app/actions";
import { CITIES, CONDITIONS, DELIVERY, FUELS, PART_CATEGORIES, findMake } from "@/data/vehicles";
import { useI18n } from "@/i18n/client";
import { parseQuery } from "@/lib/search/parseQuery";
import { guessCategory } from "@/lib/search/category";
import type { Listing } from "@/lib/types";
import { VehicleFilter } from "./VehicleFilter";

type Values = {
  kind: "WANTED" | "FOR_SALE";
  title: string;
  description: string;
  vt: string;
  make: string;
  model: string;
  year_from: string;
  year_to: string;
  cat: string;
  price: string;
  city: string;
  oem: string;
};

const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

/** Builds form values from a free-text description using the search parser. */
function fromText(text: string, base: Values): Values {
  const p = parseQuery(text);
  const bg = /[а-яА-Я]/.test(text);
  const words = p.content.map((c) => c.token).join(" ");
  const vehicle = [p.make, p.model, p.gen].filter(Boolean).join(" ");
  const title = [cap(words), vehicle && (words ? (bg ? `за ${vehicle}` : `for ${vehicle}`) : vehicle)].filter(Boolean).join(" ");
  const make = p.make ? findMake(p.make) : undefined;
  return {
    ...base,
    kind: p.kind ?? base.kind,
    title: title || base.title,
    description: base.description || text,
    vt: p.vehicleType ?? (make && make.types.length >= 1 ? make.types[0] : base.vt),
    make: p.make ?? base.make,
    model: p.model ?? (p.make ? "" : base.model),
    year_from: String(p.year ?? p.yearFrom ?? base.year_from ?? ""),
    year_to: String(p.year ?? p.yearTo ?? base.year_to ?? ""),
    cat: guessCategory(text) ?? base.cat,
    price: p.priceMax != null ? String(p.priceMax) : base.price,
    city: p.city ?? base.city,
    oem: p.codes[0]?.toUpperCase() ?? base.oem,
  };
}

export function ListingForm({
  listing,
  initialKind,
  initialText,
  userCity,
}: {
  listing?: Listing;
  initialKind?: "WANTED" | "FOR_SALE";
  initialText?: string;
  userCity?: string | null;
}) {
  const { t, locale } = useI18n();
  const [state, action, pending] = useActionState<FormState, FormData>(saveListing, undefined);

  const initial: Values = useMemo(() => {
    const base: Values = {
      kind: listing?.kind ?? initialKind ?? "WANTED",
      title: listing?.title ?? "",
      description: listing?.description ?? "",
      vt: listing?.vehicle_type ?? "",
      make: listing?.make ?? "",
      model: listing?.model ?? "",
      year_from: listing?.year_from ? String(listing.year_from) : "",
      year_to: listing?.year_to ? String(listing.year_to) : "",
      cat: listing?.part_category ?? "",
      price: String((listing?.kind === "FOR_SALE" ? listing?.price : listing?.budget_max) ?? ""),
      city: listing?.city ?? userCity ?? "",
      oem: listing?.oem_number ?? "",
    };
    return !listing && initialText ? fromText(initialText, base) : base;
  }, [listing, initialKind, initialText, userCity]);

  const [v, setV] = useState<Values>(initial);
  const [smart, setSmart] = useState(initialText ?? "");
  const [filled, setFilled] = useState(!!initialText && !listing);
  const [vehicleKey, setVehicleKey] = useState(0);
  const [previews, setPreviews] = useState<string[]>([]);
  const set = (k: keyof Values) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) =>
    setV((old) => ({ ...old, [k]: e.target.value }));

  const existingImages: string[] = listing ? JSON.parse(listing.images) : [];
  const delivery: string[] = listing ? JSON.parse(listing.delivery) : ["ECONT", "SPEEDY"];
  const want = v.kind === "WANTED";

  const runSmart = () => {
    if (!smart.trim()) return;
    setV((old) => fromText(smart, old));
    setVehicleKey((k) => k + 1);
    setFilled(true);
  };

  return (
    <form action={action} className="space-y-6">
      {listing && <input type="hidden" name="id" value={listing.id} />}

      {/* kind */}
      <fieldset className="card p-5">
        <legend className="sr-only">{t.post.whatKind}</legend>
        <p className="mb-3 font-bold">{t.post.whatKind}</p>
        <div className="grid grid-cols-2 gap-3">
          {(["WANTED", "FOR_SALE"] as const).map((k) => {
            const active = v.kind === k;
            const Icon = k === "WANTED" ? PencilLine : Tag;
            return (
              <label
                key={k}
                className={`flex cursor-pointer flex-col gap-1 rounded-xl border-2 p-3 transition sm:p-4 ${
                  active ? (k === "WANTED" ? "border-want-600 bg-want-50" : "border-sell-600 bg-sell-50") : "border-slate-200 hover:border-slate-300"
                }`}
              >
                <input type="radio" name="kind" value={k} checked={active} onChange={() => setV((o) => ({ ...o, kind: k }))} className="sr-only" />
                <span className={`flex items-center gap-2 font-bold ${active ? (k === "WANTED" ? "text-want-700" : "text-sell-700") : "text-slate-800"}`}>
                  <Icon className="h-5 w-5" />
                  {k === "WANTED" ? t.kind.wantedLong : t.kind.saleLong}
                </span>
                <span className="text-xs leading-snug text-slate-500 sm:text-sm">{k === "WANTED" ? t.post.wantedHint : t.post.saleHint}</span>
              </label>
            );
          })}
        </div>
      </fieldset>

      {/* smart fill */}
      {!listing && (
        <div className="rounded-2xl border border-dashed border-want-200 bg-want-50/60 p-5">
          <p className="flex items-center gap-2 font-bold">
            <Sparkles className="h-5 w-5 text-want-600" />
            {t.post.smartTitle}
          </p>
          <p className="mb-3 text-sm text-slate-600">{t.post.smartHint}</p>
          <div className="flex flex-col gap-2 sm:flex-row">
            <input
              value={smart}
              onChange={(e) => setSmart(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.preventDefault();
                  runSmart();
                }
              }}
              placeholder={t.post.smartPlaceholder}
              className="input flex-1"
              aria-label={t.post.smartTitle}
            />
            <button type="button" onClick={runSmart} className="btn-want">
              <Wand2 className="h-4 w-4" />
              {t.post.smartFill}
            </button>
          </div>
          {filled && <p className="mt-2 text-sm font-medium text-sell-700">✓ {t.post.smartDone}</p>}
        </div>
      )}

      {/* basics */}
      <section className="card space-y-4 p-5">
        <div>
          <label className="label" htmlFor="title">{t.post.title}</label>
          <input id="title" name="title" required minLength={5} maxLength={140} value={v.title} onChange={set("title")} placeholder={t.post.titlePlaceholder} className="input" />
        </div>
        <div>
          <label className="label" htmlFor="description">{t.post.description}</label>
          <textarea id="description" name="description" rows={4} value={v.description} onChange={set("description")} placeholder={t.post.descriptionPlaceholder} className="input resize-y" />
        </div>
      </section>

      {/* vehicle */}
      <section className="card space-y-4 p-5">
        <h2 className="font-bold">{t.post.vehicle}</h2>
        <VehicleFilter
          key={vehicleKey}
          defaults={{ vt: v.vt, make: v.make, model: v.model }}
          anyLabels={false}
          required
          layout="grid"
          onChange={(x) => setV((o) => ({ ...o, ...x }))}
        />
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <div>
            <label className="label" htmlFor="year_from">{t.post.yearFrom}</label>
            <input id="year_from" name="year_from" type="number" inputMode="numeric" min={1950} max={2030} value={v.year_from} onChange={set("year_from")} className="input" />
          </div>
          <div>
            <label className="label" htmlFor="year_to">{t.post.yearTo}</label>
            <input id="year_to" name="year_to" type="number" inputMode="numeric" min={1950} max={2030} value={v.year_to} onChange={set("year_to")} className="input" />
          </div>
          <div>
            <label className="label" htmlFor="engine">{t.post.engine}</label>
            <input id="engine" name="engine" defaultValue={listing?.engine ?? ""} placeholder={t.post.enginePlaceholder} className="input" />
          </div>
          <div>
            <label className="label" htmlFor="fuel">{t.post.fuel}</label>
            <select id="fuel" name="fuel" defaultValue={listing?.fuel ?? ""} className="input">
              <option value="">—</option>
              {FUELS.map((f) => (
                <option key={f} value={f}>{t.fuels[f]}</option>
              ))}
            </select>
          </div>
        </div>
      </section>

      {/* part */}
      <section className="card space-y-4 p-5">
        <h2 className="font-bold">{t.post.part}</h2>
        <div className="grid gap-3 sm:grid-cols-3">
          <div>
            <label className="label" htmlFor="cat">{t.post.category}</label>
            <select id="cat" name="cat" value={v.cat} onChange={set("cat")} className="input">
              <option value="">{t.post.select}</option>
              {PART_CATEGORIES.map((c) => (
                <option key={c} value={c}>{t.partCategories[c]}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="label" htmlFor="cond">{t.post.condition}</label>
            <select id="cond" name="cond" defaultValue={listing?.condition ?? (want ? "ANY" : "USED")} className="input">
              {CONDITIONS.map((c) => (
                <option key={c} value={c}>{t.conditions[c]}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="label" htmlFor="oem">{t.post.oem}</label>
            <input id="oem" name="oem" value={v.oem} onChange={set("oem")} placeholder="1K6941005" className="input" />
          </div>
        </div>
      </section>

      {/* price, place, delivery */}
      <section className="card space-y-4 p-5">
        <div className="grid gap-3 sm:grid-cols-2">
          <div>
            <label className="label" htmlFor="price">{want ? t.post.priceWanted : t.post.priceSale}</label>
            <div className="relative">
              <input id="price" name="price" type="number" inputMode="decimal" min={0} step="0.01" value={v.price} onChange={set("price")} className="input pr-9" />
              <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 font-semibold text-slate-400">€</span>
            </div>
            <label className="mt-2 flex items-center gap-2 text-sm text-slate-600">
              <input type="checkbox" name="negotiable" defaultChecked={!!listing?.negotiable} className="h-4 w-4 accent-slate-900" />
              {t.post.negotiable}
            </label>
          </div>
          <div>
            <label className="label" htmlFor="city">{t.post.city}</label>
            <select id="city" name="city" value={v.city} onChange={set("city")} className="input">
              <option value="">{t.post.select}</option>
              {CITIES.map((c) => (
                <option key={c.bg} value={c.bg}>{locale === "en" ? c.en : c.bg}</option>
              ))}
            </select>
          </div>
        </div>
        <fieldset>
          <legend className="label">{t.post.delivery}</legend>
          <div className="flex flex-wrap gap-2">
            {DELIVERY.map((d) => (
              <label key={d} className="cursor-pointer">
                <input type="checkbox" name="delivery" value={d} defaultChecked={delivery.includes(d)} className="peer sr-only" />
                <span className="chip border-slate-300 bg-surface py-1.5 text-slate-600 peer-checked:border-ink peer-checked:bg-ink peer-checked:text-on-ink peer-focus-visible:ring-2 peer-focus-visible:ring-slate-400">
                  {t.delivery[d]}
                </span>
              </label>
            ))}
          </div>
        </fieldset>
      </section>

      {/* photos */}
      <section className="card space-y-3 p-5">
        <div>
          <h2 className="font-bold">{t.post.photos}</h2>
          <p className="text-sm text-slate-500">{t.post.photosHint}</p>
        </div>
        {existingImages.length > 0 && (
          <div>
            <p className="label">{t.post.photosKeep}</p>
            <div className="flex flex-wrap gap-2">
              {existingImages.map((img) => (
                <label key={img} className="relative cursor-pointer">
                  <input type="checkbox" name="keep" value={img} defaultChecked className="peer sr-only" />
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={`/api/uploads/${img}`} alt="" className="h-20 w-24 rounded-lg object-cover opacity-40 peer-checked:opacity-100" />
                  <X className="absolute right-1 top-1 h-5 w-5 rounded-full bg-surface p-0.5 text-slate-700 shadow" />
                </label>
              ))}
            </div>
          </div>
        )}
        <label className="flex cursor-pointer flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed border-slate-300 px-4 py-6 text-sm font-medium text-slate-600 hover:border-slate-400 hover:bg-slate-50">
          <Camera className="h-7 w-7 text-slate-400" />
          {t.post.photos}
          <input
            type="file"
            name="photos"
            accept="image/jpeg,image/png,image/webp"
            multiple
            className="sr-only"
            onChange={(e) => setPreviews(Array.from(e.target.files ?? []).slice(0, 6).map((f) => URL.createObjectURL(f)))}
          />
        </label>
        {previews.length > 0 && (
          <div className="flex flex-wrap gap-2">
            {previews.map((src) => (
              // eslint-disable-next-line @next/next/no-img-element
              <img key={src} src={src} alt="" className="h-20 w-24 rounded-lg object-cover" />
            ))}
          </div>
        )}
      </section>

      {state?.error && <p className="rounded-lg bg-red-50 px-3 py-2 text-sm font-medium text-red-700">{t.post.required}</p>}

      <div className="sticky bottom-20 z-10 md:bottom-4">
        <button disabled={pending} className={`${want ? "btn-want" : "btn-sell"} w-full py-3.5 text-base shadow-lg`}>
          {pending ? t.common.loading : listing ? t.post.save : t.post.publish}
        </button>
      </div>
    </form>
  );
}
