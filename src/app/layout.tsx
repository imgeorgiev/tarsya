import type { Metadata, Viewport } from "next";
import "./globals.css";
import { I18nProvider } from "@/i18n/client";
import { getDict } from "@/i18n/server";
import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";
import { MobileNav } from "@/components/MobileNav";
import { currentUserId } from "@/lib/auth";
import { unreadCount } from "@/lib/repo";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getDict();
  return {
    title: { default: `${t.brand} – ${t.tagline}`, template: `%s · ${t.brand}` },
    description: t.home.heroSub,
  };
}

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#050506",
};

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const { locale } = await getDict();
  const uid = await currentUserId();
  const unread = uid ? unreadCount(uid) : 0;
  return (
    <html lang={locale}>
      <body className="min-h-dvh">
        <I18nProvider locale={locale}>
          <Header />
          <main className="mx-auto max-w-6xl px-4 pb-28 pt-4 md:pb-12 md:pt-6">{children}</main>
          <Footer />
          <MobileNav unread={unread} />
        </I18nProvider>
      </body>
    </html>
  );
}
