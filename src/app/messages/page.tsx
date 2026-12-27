import Link from "next/link";
import type { Metadata } from "next";
import { MessagesSquare } from "lucide-react";
import { getDict } from "@/i18n/server";
import { requireUser } from "@/lib/auth";
import { conversationsFor } from "@/lib/repo";
import { timeAgo } from "@/lib/format";
import { KindBadge } from "@/components/ListingBits";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getDict();
  return { title: t.messages.title };
}

export default async function MessagesPage() {
  const user = await requireUser("/messages");
  const { t, locale } = await getDict();
  const convs = conversationsFor(user.id);
  return (
    <div className="mx-auto max-w-3xl space-y-4">
      <h1 className="text-2xl font-extrabold tracking-tight">{t.messages.title}</h1>
      {convs.length === 0 ? (
        <div className="card flex flex-col items-center p-10 text-center">
          <MessagesSquare className="h-12 w-12 text-slate-300" />
          <p className="mt-3 max-w-sm text-sm text-slate-500">{t.messages.empty}</p>
        </div>
      ) : (
        <ul className="card divide-y divide-slate-100 overflow-hidden">
          {convs.map((c) => {
            const name = c.partner_company || c.partner_name;
            return (
              <li key={c.id}>
                <Link href={`/messages/${c.id}`} className={`flex gap-3 p-4 hover:bg-slate-50 ${c.unread ? "bg-want-50/50" : ""}`}>
                  <span className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-slate-100 font-bold text-slate-700">{name.slice(0, 1)}</span>
                  <span className="min-w-0 flex-1">
                    <span className="flex items-center justify-between gap-2">
                      <span className={`truncate ${c.unread ? "font-bold" : "font-semibold"}`}>{name}</span>
                      <span className="shrink-0 text-xs text-slate-400">{timeAgo(c.updated_at, locale)}</span>
                    </span>
                    <span className="mt-0.5 flex items-center gap-1.5 text-xs text-slate-500">
                      <KindBadge kind={c.listing_kind} t={t} />
                      <span className="truncate">{c.listing_title}</span>
                    </span>
                    <span className={`mt-1 flex items-center gap-2 text-sm ${c.unread ? "font-medium text-slate-900" : "text-slate-500"}`}>
                      <span className="truncate">
                        {c.last_sender === user.id ? `${t.messages.you}: ` : ""}
                        {c.last_body}
                      </span>
                      {c.unread > 0 && <span className="ml-auto grid h-5 min-w-5 shrink-0 place-items-center rounded-full bg-want-600 px-1 text-xs font-bold text-white">{c.unread}</span>}
                    </span>
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
