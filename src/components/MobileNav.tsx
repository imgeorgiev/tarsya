"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { House, MessageCircle, Plus, Search, UserRound } from "lucide-react";
import { useI18n } from "@/i18n/client";

export function MobileNav({ unread }: { unread: number }) {
  const { t } = useI18n();
  const path = usePathname();
  const items = [
    { href: "/", label: t.nav.home, Icon: House, active: path === "/" },
    { href: "/search", label: t.nav.search, Icon: Search, active: path.startsWith("/search") },
    { href: "/post", label: t.nav.post, Icon: Plus, active: path.startsWith("/post"), primary: true },
    { href: "/messages", label: t.nav.messages, Icon: MessageCircle, active: path.startsWith("/messages"), badge: unread },
    { href: "/account", label: t.nav.account, Icon: UserRound, active: path.startsWith("/account") || path.startsWith("/login") },
  ];
  return (
    <nav className="fixed inset-x-0 bottom-0 z-40 border-t border-slate-200 bg-surface/95 pb-[env(safe-area-inset-bottom)] backdrop-blur md:hidden">
      <ul className="grid grid-cols-5">
        {items.map(({ href, label, Icon, active, primary, badge }) => (
          <li key={href}>
            <Link href={href} className="flex flex-col items-center gap-0.5 py-2 text-[11px] font-medium">
              {primary ? (
                <span className="-mt-5 grid h-12 w-12 place-items-center rounded-full bg-want-600 text-white shadow-lg ring-4 ring-canvas">
                  <Icon className="h-6 w-6" />
                </span>
              ) : (
                <span className={`relative ${active ? "text-ink" : "text-slate-400"}`}>
                  <Icon className="h-6 w-6" strokeWidth={active ? 2.4 : 2} />
                  {badge ? (
                    <span className="absolute -right-2 -top-1 grid h-4 min-w-4 place-items-center rounded-full bg-want-600 px-1 text-[10px] font-bold text-white">
                      {badge}
                    </span>
                  ) : null}
                </span>
              )}
              <span className={active ? "text-ink" : "text-slate-500"}>{label}</span>
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
