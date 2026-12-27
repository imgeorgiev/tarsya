import type { Metadata } from "next";
import { getDict } from "@/i18n/server";
import { requireUser } from "@/lib/auth";
import { ListingForm } from "@/components/ListingForm";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getDict();
  return { title: t.post.titleNew };
}

export default async function PostPage({ searchParams }: PageProps<"/post">) {
  const sp = await searchParams;
  const kind = sp.kind === "FOR_SALE" ? "FOR_SALE" : sp.kind === "WANTED" ? "WANTED" : undefined;
  const q = typeof sp.q === "string" ? sp.q : undefined;
  const user = await requireUser(`/post${kind ? `?kind=${kind}` : ""}`);
  const { t } = await getDict();
  return (
    <div className="mx-auto max-w-3xl">
      <h1 className="mb-5 text-2xl font-extrabold tracking-tight md:text-3xl">{t.post.titleNew}</h1>
      <ListingForm initialKind={kind} initialText={q} userCity={user.city} />
    </div>
  );
}
