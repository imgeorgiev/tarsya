import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { BadgeCheck, CheckCircle2, Heart, MapPin, MessageCircle, Pencil, Phone, Truck as TruckIcon, Eye, Clock } from "lucide-react";
import { getDict } from "@/i18n/server";
import { format } from "@/i18n/dictionaries";
import { cityLabel } from "@/data/vehicles";
import { currentUserId } from "@/lib/auth";
import { run } from "@/lib/db";
import { activeListings, getListing, getUserPublic, isFavorite, myOffer, offersForListing } from "@/lib/repo";
import { findMatches } from "@/lib/search/score";
import { formatDate, formatEur, timeAgo, yearRange } from "@/lib/format";
import { deliveryOf, images, KindBadge, ListingImage, PriceTag } from "@/components/ListingBits";
import { ListingCard } from "@/components/ListingCard";
import { Gallery } from "@/components/Gallery";
import { OfferForm } from "@/components/OfferForm";
import { respondOffer, setListingStatus, startConversation, toggleFavorite } from "@/app/actions";

export async function generateMetadata({ params }: PageProps<"/listings/[id]">): Promise<Metadata> {
  const l = getListing(Number((await params).id));
  return { title: l?.title ?? "404", description: l?.description.slice(0, 160) };
}

export default async function ListingPage({ params, searchParams }: PageProps<"/listings/[id]">) {
  const { t, locale } = await getDict();
  const id = Number((await params).id);
  const isNew = (await searchParams).new === "1";
  const l = Number.isFinite(id) ? getListing(id) : undefined;
  if (!l) notFound();

  const uid = await currentUserId();
  const isOwner = uid === l.user_id;
  if (!isOwner) run("UPDATE listings SET views = views + 1 WHERE id = ?", l.id);

  const seller = getUserPublic(l.user_id)!;
  const want = l.kind === "WANTED";
  const imgs = images(l);
  const offers = want ? offersForListing(l.id) : [];
  const mine = want && uid && !isOwner ? myOffer(l.id, uid) : undefined;
  const fav = uid ? isFavorite(uid, l.id) : false;
  const matches = l.status === "ACTIVE" ? findMatches(l, activeListings(), 6) : [];
  const next = `/listings/${l.id}`;

  const facts: [string, string | null][] = [
    [t.search.vehicleType, l.vehicle_type ? t.vehicleTypes[l.vehicle_type] : null],
    [t.search.make, l.make],
    [t.search.model, l.model],
    [t.listing.years, yearRange(l.year_from, l.year_to) || null],
    [t.listing.engine, l.engine],
    [t.listing.fuel, l.fuel ? t.fuels[l.fuel as keyof typeof t.fuels] : null],
    [t.listing.category, l.part_category ? t.partCategories[l.part_category] : null],
    [t.listing.condition, l.condition ? t.conditions[l.condition] : null],
    [t.listing.oem, l.oem_number],
  ];

  const sellerName = seller.company_name || seller.name;

  return (
    <div className="space-y-10">
      {isNew && (
        <p className="flex items-center gap-2 rounded-xl bg-sell-50 px-4 py-3 text-sm font-medium text-sell-700">
          <CheckCircle2 className="h-5 w-5 shrink-0" />
          {t.listing.published}
        </p>
      )}
      {l.status === "CLOSED" && <p className="rounded-xl bg-slate-200 px-4 py-3 text-sm font-semibold text-slate-700">{t.listing.closed}</p>}

      <div className="grid gap-6 lg:grid-cols-[1fr_360px] lg:gap-8">
        {/* main column */}
        <div className="min-w-0 space-y-6">
          {imgs.length ? (
            <Gallery images={imgs} alt={l.title} />
          ) : (
            <div className="aspect-[16/9] overflow-hidden rounded-2xl md:aspect-[21/9]">
              <ListingImage l={l} t={t} big />
            </div>
          )}

          <div>
            <div className="flex flex-wrap items-center gap-2">
              <KindBadge kind={l.kind} t={t} size="md" />
              {l.part_category && <span className="chip border-slate-200 bg-surface text-slate-600">{t.partCategories[l.part_category]}</span>}
            </div>
            <h1 className="mt-3 text-2xl font-extrabold leading-tight tracking-tight md:text-3xl">{l.title}</h1>
            <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-slate-500">
              {l.city && (
                <span className="inline-flex items-center gap-1">
                  <MapPin className="h-4 w-4" />
                  {cityLabel(l.city, locale)}
                </span>
              )}
              <span className="inline-flex items-center gap-1">
                <Clock className="h-4 w-4" />
                {timeAgo(l.created_at, locale)}
              </span>
              <span className="inline-flex items-center gap-1">
                <Eye className="h-4 w-4" />
                {format(t.listing.views, { count: l.views })}
              </span>
            </div>
            <PriceTag l={l} t={t} locale={locale} className="mt-4 block text-2xl" />
          </div>

          <section className="card p-5">
            <h2 className="mb-3 font-bold">{t.listing.details}</h2>
            <dl className="grid grid-cols-1 gap-x-6 sm:grid-cols-2">
              {facts
                .filter(([, v]) => v)
                .map(([k, v]) => (
                  <div key={k} className="flex justify-between gap-4 border-b border-slate-100 py-2.5 text-sm last:border-0 sm:[&:nth-last-child(2)]:border-0">
                    <dt className="text-slate-500">{k}</dt>
                    <dd className="text-right font-medium text-slate-900">{v}</dd>
                  </div>
                ))}
            </dl>
            {deliveryOf(l).length > 0 && (
              <div className="mt-4 flex flex-wrap items-center gap-2 text-sm">
                <TruckIcon className="h-4 w-4 text-slate-400" />
                <span className="text-slate-500">{t.listing.delivery}:</span>
                {deliveryOf(l).map((d) => (
                  <span key={d} className="chip border-slate-200 bg-slate-50 py-0.5 text-slate-700">
                    {t.delivery[d as keyof typeof t.delivery]}
                  </span>
                ))}
              </div>
            )}
          </section>

          {l.description && (
            <section>
              <h2 className="mb-2 font-bold">{t.listing.description}</h2>
              <p className="whitespace-pre-line leading-relaxed text-slate-700">{l.description}</p>
            </section>
          )}

          {/* owner sees offers on their request */}
          {want && isOwner && (
            <section className="card p-5">
              <h2 className="mb-4 font-bold">
                {t.listing.offersTitle} <span className="text-slate-400">({offers.length})</span>
              </h2>
              {offers.length === 0 ? (
                <p className="text-sm text-slate-500">{t.listing.noOffers}</p>
              ) : (
                <ul className="divide-y divide-slate-100">
                  {offers.map((o) => (
                    <li key={o.id} className="flex flex-col gap-3 py-4 first:pt-0 last:pb-0 sm:flex-row sm:items-start">
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-lg font-bold">{formatEur(o.price, locale)}</span>
                          {o.condition && <span className="chip border-slate-200 py-0 text-xs text-slate-600">{t.conditions[o.condition]}</span>}
                          <OfferStatus status={o.status} t={t} />
                        </div>
                        <p className="mt-0.5 flex items-center gap-1 text-sm font-medium text-slate-700">
                          {o.seller_company || o.seller_name}
                          {o.seller_is_business ? <BadgeCheck className="h-4 w-4 text-sky-600" /> : null}
                          <span className="font-normal text-slate-400">· {timeAgo(o.created_at, locale)}</span>
                        </p>
                        {o.message && <p className="mt-1 text-sm text-slate-600">{o.message}</p>}
                      </div>
                      <div className="flex shrink-0 gap-2">
                        <form action={startConversation}>
                          <input type="hidden" name="listing_id" value={l.id} />
                          <input type="hidden" name="other_id" value={o.seller_id} />
                          <button className="btn-ghost py-2! text-sm" aria-label={t.listing.message}>
                            <MessageCircle className="h-4 w-4" />
                            <span className="sm:hidden">{t.listing.message}</span>
                          </button>
                        </form>
                        {o.status === "PENDING" && (
                          <>
                            <form action={respondOffer}>
                              <input type="hidden" name="offer_id" value={o.id} />
                              <input type="hidden" name="status" value="DECLINED" />
                              <button className="btn-ghost py-2! text-sm">{t.listing.decline}</button>
                            </form>
                            <form action={respondOffer}>
                              <input type="hidden" name="offer_id" value={o.id} />
                              <input type="hidden" name="status" value="ACCEPTED" />
                              <button className="btn-sell py-2! text-sm">{t.listing.accept}</button>
                            </form>
                          </>
                        )}
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          )}
        </div>

        {/* side column */}
        <aside className="space-y-4 lg:sticky lg:top-20 lg:self-start">
          <div className="card p-5">
            <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">{want ? t.listing.buyer : t.listing.seller}</p>
            <Link href={`/users/${seller.id}`} className="mt-2 flex items-center gap-3">
              <span className="grid h-12 w-12 shrink-0 place-items-center rounded-full bg-slate-100 text-lg font-bold text-slate-700">{sellerName.slice(0, 1)}</span>
              <span className="min-w-0">
                <span className="flex items-center gap-1 font-semibold hover:underline">
                  <span className="truncate">{sellerName}</span>
                  {seller.is_business ? <BadgeCheck className="h-4 w-4 shrink-0 text-sky-600" /> : null}
                </span>
                <span className="block text-sm text-slate-500">
                  {seller.is_business ? t.listing.business : t.listing.private}
                  {seller.city ? ` · ${cityLabel(seller.city, locale)}` : ""}
                </span>
              </span>
            </Link>
            <p className="mt-3 text-xs text-slate-500">{format(t.listing.memberSince, { date: formatDate(seller.created_at, locale) })}</p>

            {!isOwner && l.status === "ACTIVE" && (
              <div className="mt-4 grid gap-2">
                <form action={startConversation}>
                  <input type="hidden" name="listing_id" value={l.id} />
                  <button className={`${want ? "btn-ghost" : "btn-primary"} w-full`}>
                    <MessageCircle className="h-4 w-4" />
                    {uid ? (want ? t.listing.messageBuyer : t.listing.messageSeller) : t.listing.loginToMessage}
                  </button>
                </form>
                {seller.phone && uid && (
                  <a href={`tel:${seller.phone.replace(/\s/g, "")}`} className="btn-ghost w-full">
                    <Phone className="h-4 w-4" />
                    {seller.phone}
                  </a>
                )}
              </div>
            )}

            {uid && !isOwner && (
              <form action={toggleFavorite} className="mt-2">
                <input type="hidden" name="id" value={l.id} />
                <button className="btn w-full text-sm font-medium text-slate-600 hover:bg-slate-50">
                  <Heart className={`h-4 w-4 ${fav ? "fill-want-600 text-want-600" : ""}`} />
                  {fav ? t.listing.favorited : t.listing.favorite}
                </button>
              </form>
            )}

            {isOwner && (
              <div className="mt-4 grid gap-2">
                <p className="text-sm font-medium text-slate-500">{t.listing.yourListing}</p>
                <Link href={`/listings/${l.id}/edit`} className="btn-ghost w-full">
                  <Pencil className="h-4 w-4" />
                  {t.listing.edit}
                </Link>
                <form action={setListingStatus}>
                  <input type="hidden" name="id" value={l.id} />
                  <input type="hidden" name="status" value={l.status === "ACTIVE" ? "CLOSED" : "ACTIVE"} />
                  <button className="btn w-full text-sm text-slate-600 hover:bg-slate-50">{l.status === "ACTIVE" ? t.listing.close : t.listing.reopen}</button>
                </form>
              </div>
            )}
          </div>

          {want && !isOwner && l.status === "ACTIVE" && (
            <div id="offer" className="card scroll-mt-24 border-want-200 p-5">
              <h2 className="font-bold">{mine ? t.listing.updateOffer : t.listing.makeOffer}</h2>
              <p className="mb-4 mt-0.5 text-sm text-slate-500">{mine ? `${t.listing.yourOffer}: ${formatEur(mine.price, locale)}` : t.listing.makeOfferSub}</p>
              {uid ? (
                <OfferForm listingId={l.id} existing={mine ? { price: mine.price, message: mine.message, condition: mine.condition } : undefined} />
              ) : (
                <Link href={`/login?next=${encodeURIComponent(next)}`} className="btn-want w-full">
                  {t.listing.loginToOffer}
                </Link>
              )}
            </div>
          )}

          {want && !isOwner && (
            <p className="px-1 text-sm text-slate-500">
              {offers.length === 1 ? t.listing.oneOffer : format(t.listing.offers, { count: offers.length })}
            </p>
          )}
        </aside>
      </div>

      {/* mobile action bar */}
      {!isOwner && l.status === "ACTIVE" && (
        <>
          <div className="h-14 md:hidden" />
          <div className="fixed inset-x-0 bottom-[calc(3.95rem+env(safe-area-inset-bottom))] z-30 flex items-center gap-3 border-t border-slate-200 bg-surface/95 px-4 py-2.5 backdrop-blur md:hidden">
            <PriceTag l={l} t={t} locale={locale} className="min-w-0 flex-1 truncate text-lg" />
            {want ? (
              <a href="#offer" className="btn-want shrink-0 py-2!">
                {mine ? t.listing.updateOffer : t.listing.makeOffer}
              </a>
            ) : (
              <form action={startConversation} className="shrink-0">
                <input type="hidden" name="listing_id" value={l.id} />
                <button className="btn-primary py-2!">
                  <MessageCircle className="h-4 w-4" />
                  {uid ? t.listing.messageSeller : t.nav.login}
                </button>
              </form>
            )}
          </div>
        </>
      )}

      {/* two-sided matches */}
      {l.status === "ACTIVE" && (
        <section>
          <h2 className="text-xl font-bold tracking-tight">{want ? t.listing.matchesForWanted : t.listing.matchesForSale}</h2>
          <p className="mb-4 mt-0.5 text-sm text-slate-500">{want ? t.listing.matchesForWantedSub : t.listing.matchesForSaleSub}</p>
          {matches.length === 0 ? (
            <p className="card p-5 text-sm text-slate-500">{t.listing.noMatches}</p>
          ) : (
            <div className="grid gap-3 sm:grid-cols-2 sm:gap-4 lg:grid-cols-3">
              {matches.map((m) => (
                <ListingCard key={m.listing.id} l={m.listing} t={t} locale={locale} compact />
              ))}
            </div>
          )}
        </section>
      )}
    </div>
  );
}

function OfferStatus({ status, t }: { status: string; t: Awaited<ReturnType<typeof getDict>>["t"] }) {
  const map: Record<string, [string, string]> = {
    PENDING: [t.listing.pending, "bg-amber-50 text-amber-700 border-amber-200"],
    ACCEPTED: [t.listing.accepted, "bg-sell-50 text-sell-700 border-sell-200"],
    DECLINED: [t.listing.declined, "bg-slate-100 text-slate-500 border-slate-200"],
  };
  const [label, cls] = map[status] ?? map.PENDING;
  return <span className={`chip py-0 text-xs ${cls}`}>{label}</span>;
}
