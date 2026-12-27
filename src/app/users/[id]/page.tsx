import { notFound } from "next/navigation";
import { BadgeCheck, MapPin } from "lucide-react";
import { getDict } from "@/i18n/server";
import { format } from "@/i18n/dictionaries";
import { cityLabel } from "@/data/vehicles";
import { getUserPublic, listingsByUser } from "@/lib/repo";
import { formatDate } from "@/lib/format";
import { ListingCard } from "@/components/ListingCard";

export default async function UserPage({ params }: PageProps<"/users/[id]">) {
  const { t, locale } = await getDict();
  const u = getUserPublic(Number((await params).id));
  if (!u) notFound();
  const items = listingsByUser(u.id);
  const name = u.company_name || u.name;
  return (
    <div className="space-y-6">
      <div className="card flex items-center gap-4 p-5">
        <span className="grid h-16 w-16 shrink-0 place-items-center rounded-full bg-want-600 text-2xl font-bold text-white">{name.slice(0, 1)}</span>
        <div className="min-w-0">
          <h1 className="flex items-center gap-1.5 text-xl font-extrabold tracking-tight">
            <span className="truncate">{name}</span>
            {u.is_business ? <BadgeCheck className="h-5 w-5 shrink-0 text-sky-600" /> : null}
          </h1>
          <p className="text-sm text-slate-500">
            {u.is_business ? t.listing.business : t.listing.private}
            {u.city && (
              <span className="ml-2 inline-flex items-center gap-0.5">
                <MapPin className="h-3.5 w-3.5" />
                {cityLabel(u.city, locale)}
              </span>
            )}
          </p>
          <p className="text-xs text-slate-400">{format(t.listing.memberSince, { date: formatDate(u.created_at, locale) })}</p>
        </div>
      </div>
      <h2 className="text-lg font-bold">{format(t.common.listingsBy, { name })} <span className="text-slate-400">({items.length})</span></h2>
      <div className="grid gap-3 sm:grid-cols-2 sm:gap-4 lg:grid-cols-3">
        {items.map((l) => (
          <ListingCard key={l.id} l={l} t={t} locale={locale} compact />
        ))}
      </div>
    </div>
  );
}
