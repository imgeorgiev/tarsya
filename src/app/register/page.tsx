import type { Metadata } from "next";
import { getDict } from "@/i18n/server";
import { RegisterForm } from "@/components/AuthForms";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getDict();
  return { title: t.auth.registerTitle };
}

export default async function RegisterPage({ searchParams }: PageProps<"/register">) {
  const { t } = await getDict();
  const next = (await searchParams).next;
  return (
    <div className="mx-auto max-w-lg space-y-5 py-4">
      <div>
        <h1 className="text-2xl font-extrabold tracking-tight">{t.auth.registerTitle}</h1>
        <p className="mt-1 text-slate-500">{t.auth.registerSub}</p>
      </div>
      <div className="card p-5">
        <RegisterForm next={typeof next === "string" ? next : undefined} />
      </div>
    </div>
  );
}
