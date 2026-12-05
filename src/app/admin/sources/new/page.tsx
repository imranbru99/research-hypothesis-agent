import { prisma } from "@/lib/prisma";
import { requirePermission } from "@/lib/actor";
import { ActionForm } from "@/components/action-form";
import { Field, PageIntro, SelectField, TextArea } from "@/components/ui";
import { createSource } from "@/server/notebook-actions";

export default async function AdminNewSourcePage() {
  await requirePermission("notebook.write", "/admin/sources");
  const [users, questions] = await Promise.all([
    prisma.user.findMany({ orderBy: { name: "asc" }, select: { id: true, name: true, email: true } }),
    prisma.studyQuestion.findMany({ orderBy: { title: "asc" }, select: { id: true, title: true, userId: true } }),
  ]);
  return (
    <div>
      <PageIntro
        eyebrow="Sources"
        title="New source"
        lede="If you also pick a question, the source is stored under that question’s owner."
      />
      <div className="card max-w-2xl">
        <ActionForm action={createSource} submitLabel="Save source">
          <input type="hidden" name="fromAdmin" value="1" />
          <SelectField
            label="Owner, if no question is chosen"
            name="ownerId"
            options={users.map((user) => ({ value: user.id, label: `${user.name} (${user.email})` }))}
          />
          <SelectField
            label="Question"
            name="questionId"
            options={[{ value: "", label: "Library only" }, ...questions.map((item) => ({ value: item.id, label: item.title }))]}
          />
          <Field label="Title" name="title" required />
          <Field label="Year" name="year" required />
          <TextArea label="Note" name="note" rows={5} />
        </ActionForm>
      </div>
    </div>
  );
}
