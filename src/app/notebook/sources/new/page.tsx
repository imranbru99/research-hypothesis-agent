import { requireActor } from "@/lib/actor";
import { prisma } from "@/lib/prisma";
import { ActionForm } from "@/components/action-form";
import { Field, PageIntro, SelectField, TextArea } from "@/components/ui";
import { createSource } from "@/server/notebook-actions";

export default async function NewSourcePage({
  searchParams,
}: {
  searchParams: Promise<{ questionId?: string }>;
}) {
  const actor = await requireActor();
  const query = await searchParams;
  const questions = await prisma.studyQuestion.findMany({
    where: { userId: actor.id },
    orderBy: { title: "asc" },
    select: { id: true, title: true },
  });
  const questionId = questions.some((item) => item.id === query.questionId) ? query.questionId ?? "" : "";
  return (
    <div>
      <PageIntro eyebrow="Sources" title="New source" lede="Record what you looked at. The bench will not fetch a paper for you." />
      <div className="card max-w-2xl">
        <ActionForm action={createSource} submitLabel="Save source">
          <Field label="Title" name="title" required />
          <Field label="Year" name="year" required hint="Four digits, from 1800 to 2100." />
          <TextArea label="Note" name="note" rows={5} hint="What the source contains and why it sits next to the question." />
          <SelectField
            label="Question"
            name="questionId"
            defaultValue={questionId}
            options={[{ value: "", label: "Keep in the library" }, ...questions.map((item) => ({ value: item.id, label: item.title }))]}
          />
        </ActionForm>
      </div>
    </div>
  );
}
