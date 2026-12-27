import Link from "next/link";
import { MessageCircle, Plus, Search, UserRound } from "lucide-react";
import { getDict } from "@/i18n/server";
import { currentUser } from "@/lib/auth";
import { unreadCount } from "@/lib/repo";
import { LangToggle } from "./LangToggle";
import { Logo } from "./Icons";

export async function Header() {
  const { t } = await getDict();
  const user = await currentUser();
  const unread = user ? unreadCount(user.id) : 0;
  return (
    <header className="sticky top-0 z-40 border-b border-slate-200 bg-surface/95 backdrop-blur">
      <div className="mx-auto flex h-16 max-w-6xl items-center gap-4 px-4">
        <Link href="/" className="shrink-0" aria-label={t.brand}>
          <Logo label={t.brand} />
        </Link>

        <form action="/search" className="relative hidden flex-1 md:block">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            name="q"
            placeholder={t.home.searchPlaceholder}
            className="input rounded-full! border-slate-200 bg-slate-100 py-2! pl-9 shadow-none focus:bg-surface"
            aria-label={t.nav.search}
          />
        </form>

        <div className="ml-auto flex items-center gap-1 md:gap-2">
          <LangToggle />
          <Link href="/messages" className="relative hidden rounded-lg p-2 text-slate-600 hover:bg-slate-100 hover:text-slate-900 md:block" aria-label={t.nav.messages}>
            <MessageCircle className="h-5 w-5" />
            {unread > 0 && (
              <span className="absolute right-0.5 top-0.5 grid h-4 min-w-4 place-items-center rounded-full bg-want-600 px-1 text-[10px] font-bold text-white">{unread}</span>
            )}
          </Link>
          {user ? (
            <Link href="/account" className="hidden items-center gap-2 rounded-lg px-2 py-1.5 text-sm font-medium text-slate-700 hover:bg-slate-100 md:flex">
              <span className="grid h-7 w-7 place-items-center rounded-full bg-slate-200 text-xs font-bold text-slate-700">{user.name.slice(0, 1)}</span>
              <span className="max-w-28 truncate">{user.name.split(" ")[0]}</span>
            </Link>
          ) : (
            <Link href="/login" className="hidden items-center gap-1.5 rounded-lg px-3 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-100 md:flex">
              <UserRound className="h-4 w-4" />
              {t.nav.login}
            </Link>
          )}
          <Link href="/post" className="btn-want hidden py-2! text-sm md:inline-flex">
            <Plus className="h-4 w-4" />
            {t.nav.post}
          </Link>
          {!user && (
            <Link href="/login" className="rounded-lg px-2 py-1.5 text-sm font-semibold text-slate-700 md:hidden">
              {t.nav.login}
            </Link>
          )}
        </div>
      </div>
    </header>
  );
}
