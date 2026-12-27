import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getDict } from "@/i18n/server";
import { currentUserId } from "@/lib/auth";
import { LoginForm } from "@/components/AuthForms";
import { DemoLogin } from "@/components/DemoLogin";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getDict();
  return { title: t.auth.loginTitle };
}

export default async function LoginPage({ searchParams }: PageProps<"/login">) {
  const { t } = await getDict();
  const next = (await searchParams).next;
  const nextPath = typeof next === "string" ? next : undefined;
  if (await currentUserId()) redirect(nextPath ?? "/account");
  return (
    <div className="mx-auto max-w-md space-y-5 py-4">
      <div>
        <h1 className="text-2xl font-extrabold tracking-tight">{t.auth.loginTitle}</h1>
        <p className="mt-1 text-slate-500">{t.auth.loginSub}</p>
      </div>
      <DemoLogin t={t} next={nextPath} />
      <div className="flex items-center gap-3 text-xs font-medium uppercase text-slate-400">
        <span className="h-px flex-1 bg-slate-200" />
        {t.auth.or}
        <span className="h-px flex-1 bg-slate-200" />
      </div>
      <div className="card p-5">
        <LoginForm next={nextPath} />
      </div>
    </div>
  );
}
