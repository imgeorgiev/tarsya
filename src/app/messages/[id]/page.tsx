import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { getDict } from "@/i18n/server";
import { requireUser } from "@/lib/auth";
import { run } from "@/lib/db";
import { conversationFor, messagesIn } from "@/lib/repo";
import { KindBadge } from "@/components/ListingBits";
import { Chat } from "@/components/Chat";

export default async function ConversationPage({ params }: PageProps<"/messages/[id]">) {
  const id = Number((await params).id);
  const user = await requireUser(`/messages/${id}`);
  const { t, locale } = await getDict();
  const conv = conversationFor(id, user.id);
  if (!conv) notFound();
  run("UPDATE messages SET read_at = strftime('%Y-%m-%dT%H:%M:%fZ','now') WHERE conversation_id = ? AND sender_id != ? AND read_at IS NULL", id, user.id);
  const fmt = new Intl.DateTimeFormat(locale === "bg" ? "bg-BG" : "en-GB", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });
  const msgs = messagesIn(id).map((m) => ({ id: m.id, mine: m.sender_id === user.id, body: m.body, time: fmt.format(new Date(m.created_at)) }));
  const name = conv.partner_company || conv.partner_name;
  return (
    <div className="mx-auto max-w-3xl">
      <div className="sticky top-16 z-10 -mx-4 flex items-center gap-3 border-b border-slate-200 bg-canvas/95 px-4 py-3 backdrop-blur md:mx-0 md:px-0">
        <Link href="/messages" className="rounded-lg p-1.5 hover:bg-slate-200" aria-label={t.listing.back}>
          <ArrowLeft className="h-5 w-5" />
        </Link>
        <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-slate-200 font-bold text-slate-700">{name.slice(0, 1)}</span>
        <div className="min-w-0">
          <Link href={`/users/${conv.partner_id}`} className="block truncate font-semibold hover:underline">{name}</Link>
          <Link href={`/listings/${conv.listing_id}`} className="flex items-center gap-1.5 text-xs text-slate-500 hover:underline">
            <KindBadge kind={conv.listing_kind} t={t} />
            <span className="truncate">{conv.listing_title}</span>
          </Link>
        </div>
      </div>
      <Chat conversationId={id} messages={msgs} />
    </div>
  );
}
