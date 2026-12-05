import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { requirePermission } from "@/lib/actor";
import { readQuery } from "@/lib/query";
import { ActionForm } from "@/components/action-form";
import { ConfirmSubmit } from "@/components/confirm-submit";
import { Field, PageIntro, QueryBanner, SelectField, TextArea } from "@/components/ui";
import { deleteSource, updateSource } from "@/server/notebook-actions";

export default async function AdminSourcePage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  await requirePermission("admin.access");
  const { id } = await params;
  const query = await readQuery(searchParams);
  const source = await prisma.source.findUnique({ where: { id }, include: { user: true } });
  if (!source) notFound();
  const questions = await prisma.studyQuestion.findMany({
    where: { userId: source.userId },
    orderBy: { title: "asc" },
    select: { id: true, title: true },
  });
  return (
    <div>
      <PageIntro eyebrow="Sources" title={source.title} lede={`${source.year} · ${source.user.email}`} />
      <QueryBanner error={query.error} notice={query.notice} />
      <div className="card max-w-2xl">
        <ActionForm action={updateSource} submitLabel="Save source">
          <input type="hidden" name="id" value={source.id} />
          <input type="hidden" name="returnTo" value={`/admin/sources/${source.id}`} />
          <Field label="Title" name="title" defaultValue={source.title} required />
          <Field label="Year" name="year" defaultValue={String(source.year)} required />
          <TextArea label="Note" name="note" defaultValue={source.note} rows={5} />
          <SelectField
            label="Question"
            name="questionId"
            defaultValue={source.questionId ?? ""}
            options={[{ value: "", label: "Library only" }, ...questions.map((item) => ({ value: item.id, label: item.title }))]}
          />
        </ActionForm>
      </div>
      <form className="mt-4" action={deleteSource}>
        <input type="hidden" name="id" value={source.id} />
        <input type="hidden" name="returnTo" value="/admin/sources" />
        <ConfirmSubmit label="Delete source" confirm="Delete this source?" className="btn btn-danger" />
      </form>
    </div>
  );
}
