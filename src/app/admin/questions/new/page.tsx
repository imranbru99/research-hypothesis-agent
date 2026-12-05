import { prisma } from "@/lib/prisma";
import { requirePermission } from "@/lib/actor";
import { ActionForm } from "@/components/action-form";
import { Field, PageIntro, SelectField, TextArea } from "@/components/ui";
import { QUESTION_STATUSES } from "@/lib/hypothesis";
import { labelize } from "@/lib/text";
import { createQuestion } from "@/server/notebook-actions";

export default async function AdminNewQuestionPage() {
  await requirePermission("notebook.write", "/admin/questions");
  const users = await prisma.user.findMany({ orderBy: { name: "asc" }, select: { id: true, name: true, email: true } });
  return (
    <div>
      <PageIntro eyebrow="Questions" title="New question for a researcher" />
      <div className="card max-w-2xl">
        <ActionForm action={createQuestion} submitLabel="Save question">
          <input type="hidden" name="fromAdmin" value="1" />
          <SelectField
            label="Owner"
            name="ownerId"
            required
            options={users.map((user) => ({ value: user.id, label: `${user.name} (${user.email})` }))}
          />
          <Field label="Title" name="title" required />
          <TextArea label="Research question" name="prompt" required rows={4} />
          <TextArea label="Mechanism" name="mechanism" required rows={3} />
          <Field label="Discipline" name="discipline" />
          <SelectField
            label="Status"
            name="status"
            defaultValue="OPEN"
            options={QUESTION_STATUSES.map((value) => ({ value, label: labelize(value) }))}
          />
        </ActionForm>
      </div>
    </div>
  );
}
