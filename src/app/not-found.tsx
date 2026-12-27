import Link from "next/link";
import { SearchX } from "lucide-react";
import { getDict } from "@/i18n/server";

export default async function NotFound() {
  const { t } = await getDict();
  return (
    <div className="flex flex-col items-center py-20 text-center">
      <SearchX className="h-14 w-14 text-slate-300" />
      <h1 className="mt-4 text-2xl font-bold">{t.common.notFound}</h1>
      <Link href="/" className="btn-primary mt-6">{t.common.backHome}</Link>
    </div>
  );
}
