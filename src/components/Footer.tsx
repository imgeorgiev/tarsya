import { getDict } from "@/i18n/server";

export async function Footer() {
  const { t } = await getDict();
  return (
    <footer className="mt-16 hidden border-t border-slate-200 bg-surface md:block">
      <div className="mx-auto flex max-w-6xl flex-col gap-1 px-4 py-8 text-sm text-slate-500 sm:flex-row sm:items-center sm:justify-between">
        <p>{t.common.footer}</p>
        <p>© {new Date().getFullYear()} {t.brand} · {t.common.demoBanner}</p>
      </div>
    </footer>
  );
}
