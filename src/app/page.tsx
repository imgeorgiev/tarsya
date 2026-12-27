import Link from "next/link";
import { Handshake, MessagesSquare, PencilLine, Search } from "lucide-react";
import { getDict } from "@/i18n/server";
import { countActive, countsByVehicleType, latestListings } from "@/lib/repo";
import { ListingCard } from "@/components/ListingCard";
import { SectionHeader } from "@/components/SectionHeader";
import { VehicleIcon } from "@/components/Icons";

const TILES = ["CAR", "TRACTOR", "TRUCK", "CONSTRUCTION", "COMBINE", "VAN", "MOTORCYCLE"] as const;

const EXAMPLES = {
  bg: ["ляв фар голф 5 до 80 €", "хидравлична помпа мтз 82", "скоростна кутия е46", "tarsya dyuzi john deere"],
  en: ["golf 5 headlight under 80 eur", "mtz 82 hydraulic pump", "e46 gearbox", "jcb 3cx bucket teeth"],
};

export default async function Home() {
  const { t, locale } = await getDict();
  const wanted = latestListings("WANTED", 6);
  const forSale = latestListings("FOR_SALE", 8);
  const counts = countsByVehicleType();
  const total = countActive();

  return (
    <div className="space-y-12 md:space-y-16">
      {/* hero */}
      <section className="relative -mx-4 overflow-hidden border-slate-200 bg-surface px-4 md:border pb-8 pt-8 text-white md:mx-0 md:rounded-3xl md:px-10 md:pb-12 md:pt-12">
        <div className="pointer-events-none absolute -right-24 -top-24 h-80 w-80 rounded-full bg-want-600/30 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-32 left-1/3 h-72 w-72 rounded-full bg-sell-600/20 blur-3xl" />
        <div className="relative max-w-3xl">
          <p className="mb-3 inline-flex items-center gap-2 rounded-full bg-white/10 px-3 py-1 text-xs font-semibold text-white/80">
            <span className="h-1.5 w-1.5 rounded-full bg-sell-500" />
            {total} {t.home.stats}
          </p>
          <h1 className="text-3xl font-extrabold leading-tight tracking-tight md:text-5xl">{t.home.heroTitle}</h1>
          <p className="mt-3 max-w-2xl text-base text-white/70 md:text-lg">{t.home.heroSub}</p>

          <form action="/search" className="mt-6">
            <div className="mb-3 inline-flex rounded-full bg-white/10 p-1 text-sm font-semibold">
              {[
                { v: "", label: t.kind.ALL },
                { v: "FOR_SALE", label: t.kind.filterSale },
                { v: "WANTED", label: t.kind.filterWanted },
              ].map((o) => (
                <label key={o.v} className="cursor-pointer">
                  <input type="radio" name="kind" value={o.v} defaultChecked={o.v === ""} className="peer sr-only" />
                  <span className="block rounded-full px-4 py-1.5 text-white/70 transition peer-checked:bg-white peer-checked:text-black peer-focus-visible:ring-2 peer-focus-visible:ring-white">
                    {o.label}
                  </span>
                </label>
              ))}
            </div>
            <div className="flex flex-col gap-2 sm:flex-row sm:rounded-2xl sm:border sm:border-slate-300 sm:bg-canvas sm:p-1.5 sm:shadow-xl">
              <div className="relative flex-1">
                <Search className="pointer-events-none absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-slate-400" />
                <input
                  name="q"
                  placeholder={t.home.searchPlaceholder}
                  className="w-full rounded-xl border border-slate-300 bg-canvas py-3.5 pl-12 sm:border-0 pr-4 text-base text-slate-900 placeholder:text-slate-400 outline-none sm:py-3"
                  aria-label={t.nav.search}
                />
              </div>
              <button className="btn-want rounded-xl px-6 py-3.5 text-base sm:py-3">{t.home.searchButton}</button>
            </div>
          </form>
          <div className="mt-3 flex flex-wrap items-center gap-2 text-sm">
            <span className="text-white/50">{t.home.tryExamples}</span>
            {EXAMPLES[locale].map((ex) => (
              <Link key={ex} href={`/search?q=${encodeURIComponent(ex)}`} className="rounded-full border border-white/15 px-3 py-1 text-white/80 hover:bg-white/10">
                {ex}
              </Link>
            ))}
          </div>
          <div className="mt-6 flex flex-col gap-2 sm:flex-row">
            <Link href="/post?kind=WANTED" className="btn bg-white text-black hover:bg-white/90">
              <PencilLine className="h-4 w-4" />
              {t.home.postWantedCta}
            </Link>
            <Link href="/post?kind=FOR_SALE" className="btn border border-white/25 text-white hover:bg-white/10">
              {t.home.postSaleCta}
            </Link>
          </div>
        </div>
      </section>

      {/* vehicle types */}
      <section>
        <SectionHeader title={t.home.browseByType} />
        <div className="no-scrollbar -mx-4 flex gap-3 overflow-x-auto px-4 pb-1 md:mx-0 md:grid md:grid-cols-7 md:overflow-visible md:px-0">
          {TILES.map((vt) => (
            <Link
              key={vt}
              href={`/search?vt=${vt}`}
              className="card flex w-28 shrink-0 flex-col items-center gap-2 p-4 text-center transition hover:-translate-y-0.5 hover:border-slate-300 hover:shadow-md md:w-auto"
            >
              <span className="grid h-12 w-12 place-items-center rounded-xl bg-slate-100 text-slate-700">
                <VehicleIcon vt={vt} className="h-7 w-7" strokeWidth={1.6} />
              </span>
              <span className="text-sm font-semibold leading-tight text-slate-800">{t.vehicleTypes[vt]}</span>
              <span className="text-xs text-slate-500">{counts[vt] ?? 0}</span>
            </Link>
          ))}
        </div>
      </section>

      {/* wanted */}
      <section>
        <SectionHeader title={t.home.latestWanted} sub={t.home.latestWantedSub} href="/search?kind=WANTED" linkLabel={t.home.seeAll} />
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {wanted.map((l) => (
            <ListingCard key={l.id} l={l} t={t} locale={locale} compact />
          ))}
        </div>
      </section>

      {/* for sale */}
      <section>
        <SectionHeader title={t.home.latestSale} href="/search?kind=FOR_SALE" linkLabel={t.home.seeAll} />
        <div className="grid gap-3 sm:grid-cols-2 sm:gap-4 lg:grid-cols-4">
          {forSale.map((l) => (
            <ListingCard key={l.id} l={l} t={t} locale={locale} />
          ))}
        </div>
      </section>

      {/* how it works */}
      <section className="card p-6 md:p-10">
        <h2 className="text-xl font-bold tracking-tight md:text-2xl">{t.home.howTitle}</h2>
        <ol className="mt-6 grid gap-6 md:grid-cols-3">
          {[
            { Icon: PencilLine, title: t.home.how1t, desc: t.home.how1d },
            { Icon: MessagesSquare, title: t.home.how2t, desc: t.home.how2d },
            { Icon: Handshake, title: t.home.how3t, desc: t.home.how3d },
          ].map(({ Icon, title, desc }, i) => (
            <li key={title} className="flex gap-4">
              <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-want-50 text-want-600">
                <Icon className="h-5 w-5" />
              </span>
              <div>
                <h3 className="font-semibold">
                  {i + 1}. {title}
                </h3>
                <p className="mt-1 text-sm leading-relaxed text-slate-600">{desc}</p>
              </div>
            </li>
          ))}
        </ol>
        <Link href="/post?kind=WANTED" className="btn-want mt-8">
          {t.home.postWantedCta}
        </Link>
      </section>
    </div>
  );
}
