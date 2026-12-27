import { notFound, redirect } from "next/navigation";
import { getDict } from "@/i18n/server";
import { requireUser } from "@/lib/auth";
import { getListing } from "@/lib/repo";
import { ListingForm } from "@/components/ListingForm";

export default async function EditPage({ params }: PageProps<"/listings/[id]/edit">) {
  const id = Number((await params).id);
  const user = await requireUser(`/listings/${id}/edit`);
  const l = getListing(id);
  if (!l) notFound();
  if (l.user_id !== user.id) redirect(`/listings/${id}`);
  const { t } = await getDict();
  return (
    <div className="mx-auto max-w-3xl">
      <h1 className="mb-5 text-2xl font-extrabold tracking-tight md:text-3xl">{t.post.titleEdit}</h1>
      <ListingForm listing={l} />
    </div>
  );
}
