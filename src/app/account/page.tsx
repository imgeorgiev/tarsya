import Link from "next/link";
import type { Metadata } from "next";
import { BadgeCheck, LogOut, MessageCircle, Plus } from "lucide-react";
import { getDict } from "@/i18n/server";
import { requireUser } from "@/lib/auth";
import { favoriteListings, listingsByUser, offersReceived, offersSent, pendingOffersCount, type OfferRow } from "@/lib/repo";
import { formatEur, timeAgo } from "@/lib/format";
import type { Dict, Locale } from "@/i18n/dictionaries";
import { ListingCard } from "@/components/ListingCard";
import { ProfileForm } from "@/components/ProfileForm";
import { logout, respondOffer, startConversation } from "@/app/actions";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getDict();
  return { title: t.account.title };
}

const TABS = ["listings", "received", "sent", "favorites", "profile"] as const;

export default async function AccountPage({ searchParams }: PageProps<"/account">) {
  const user = await requireUser("/account");
  const { t, locale } = await getDict();
  const tabParam = (await searchParams).tab;
  const tab = (TABS as readonly string[]).includes(tabParam as string) ? (tabParam as (typeof TABS)[number]) : "listings";
  const pending = pendingOffersCount(user.id);

  const labels: Record<(typeof TABS)[number], string> = {
    listings: t.account.myListings,
    received: t.account.offersReceived,
    sent: t.account.offersSent,
    favorites: t.account.favorites,
    profile: t.account.profile,
  };

  return (
    <div className="space-y-5">
      <div className="flex items-center gap-4">
        <span className="grid h-14 w-14 shrink-0 place-items-center rounded-full bg-want-600 text-xl font-bold text-white">{user.name.slice(0, 1)}</span>
        <div className="min-w-0 flex-1">
          <h1 className="flex items-center gap-1.5 truncate text-xl font-extrabold tracking-tight md:text-2xl">
            {user.company_name || user.name}
            {user.is_business ? <BadgeCheck className="h-5 w-5 shrink-0 text-sky-600" /> : null}
          </h1>
          <p className="truncate text-sm text-slate-500">{user.email}</p>
        </div>
        <form action={logout}>
          <button className="btn-ghost py-2! text-sm">
            <LogOut className="h-4 w-4" />
            <span className="hidden sm:inline">{t.nav.logout}</span>
          </button>
        </form>
      </div>

      <nav className="no-scrollbar -mx-4 flex gap-1 overflow-x-auto border-b border-slate-200 px-4 md:mx-0 md:px-0">
        {TABS.map((k) => (
          <Link
            key={k}
            href={`/account?tab=${k}`}
            className={`-mb-px flex shrink-0 items-center gap-1.5 border-b-2 px-3 py-2.5 text-sm font-semibold ${
              tab === k ? "border-ink text-ink" : "border-transparent text-slate-500 hover:text-slate-800"
            }`}
          >
            {labels[k]}
            {k === "received" && pending > 0 && (
              <span className="grid h-5 min-w-5 place-items-center rounded-full bg-want-600 px-1 text-xs text-white">{pending}</span>
            )}
          </Link>
        ))}
      </nav>

      {tab === "listings" && <MyListings userId={user.id} t={t} locale={locale} />}
      {tab === "received" && <OfferList offers={offersReceived(user.id)} t={t} locale={locale} received />}
      {tab === "sent" && <OfferList offers={offersSent(user.id)} t={t} locale={locale} />}
      {tab === "favorites" && <Grid items={favoriteListings(user.id)} t={t} locale={locale} />}
      {tab === "profile" && (
        <div className="card max-w-2xl p-5">
          <ProfileForm user={user} />
        </div>
      )}
    </div>
  );
}

function MyListings({ userId, t, locale }: { userId: number; t: Dict; locale: Locale }) {
  const items = listingsByUser(userId, true);
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-2">
        <Link href="/post?kind=WANTED" className="btn-want py-2! text-sm">
          <Plus className="h-4 w-4" />
          {t.home.postWantedCta}
        </Link>
        <Link href="/post?kind=FOR_SALE" className="btn-ghost py-2! text-sm">
          <Plus className="h-4 w-4" />
          {t.home.postSaleCta}
        </Link>
      </div>
      <Grid items={items} t={t} locale={locale} showStatus />
    </div>
  );
}

function Grid({ items, t, locale, showStatus }: { items: ReturnType<typeof listingsByUser>; t: Dict; locale: Locale; showStatus?: boolean }) {
  if (!items.length) return <p className="card p-6 text-center text-sm text-slate-500">{t.account.empty}</p>;
  return (
    <div className="grid gap-3 sm:grid-cols-2 sm:gap-4 lg:grid-cols-3">
      {items.map((l) => (
        <div key={l.id} className={`relative ${l.status === "CLOSED" ? "opacity-60" : ""}`}>
          <ListingCard l={l} t={t} locale={locale} compact />
          {showStatus && l.status === "CLOSED" && (
            <span className="absolute right-2 top-2 rounded-md bg-slate-300 px-2 py-0.5 text-[11px] font-bold uppercase text-slate-900">{t.account.closed}</span>
          )}
        </div>
      ))}
    </div>
  );
}

function OfferList({ offers, t, locale, received }: { offers: OfferRow[]; t: Dict; locale: Locale; received?: boolean }) {
  if (!offers.length) return <p className="card p-6 text-center text-sm text-slate-500">{t.account.empty}</p>;
  const statusCls: Record<string, string> = {
    PENDING: "bg-amber-50 text-amber-700 border-amber-200",
    ACCEPTED: "bg-sell-50 text-sell-700 border-sell-200",
    DECLINED: "bg-slate-100 text-slate-500 border-slate-200",
  };
  const statusLabel: Record<string, string> = { PENDING: t.listing.pending, ACCEPTED: t.listing.accepted, DECLINED: t.listing.declined };
  return (
    <ul className="card divide-y divide-slate-100">
      {offers.map((o) => (
        <li key={o.id} className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center">
          <div className="min-w-0 flex-1">
            <Link href={`/listings/${o.listing_id}`} className="font-semibold hover:underline">
              {o.listing_title}
            </Link>
            <div className="mt-1 flex flex-wrap items-center gap-2 text-sm">
              <span className="text-lg font-bold">{formatEur(o.price, locale)}</span>
              <span className={`chip py-0 text-xs ${statusCls[o.status]}`}>{statusLabel[o.status]}</span>
              <span className="text-slate-500">
                {received ? `${o.seller_company || o.seller_name} · ` : ""}
                {timeAgo(o.created_at, locale)}
              </span>
            </div>
            {o.message && <p className="mt-1 line-clamp-2 text-sm text-slate-600">{o.message}</p>}
          </div>
          <div className="flex shrink-0 gap-2">
            <form action={startConversation}>
              <input type="hidden" name="listing_id" value={o.listing_id} />
              {received && <input type="hidden" name="other_id" value={o.seller_id} />}
              <button className="btn-ghost py-2! text-sm">
                <MessageCircle className="h-4 w-4" />
                {t.listing.message}
              </button>
            </form>
            {received && o.status === "PENDING" && (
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
  );
}
