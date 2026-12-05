import { ActionForm } from "@/components/action-form";
import { Field, PageIntro, SelectField, TextArea } from "@/components/ui";
import { QUESTION_STATUSES } from "@/lib/hypothesis";
import { labelize } from "@/lib/text";
import { createQuestion } from "@/server/notebook-actions";

export default function NewQuestionPage() {
  return (
    <div>
      <PageIntro
        eyebrow="Questions"
        title="New study question"
        lede="Write the question and the mechanism in your own words. Variables come next."
      />
      <div className="card max-w-2xl">
        <ActionForm action={createQuestion} submitLabel="Save question">
          <input type="hidden" name="returnTo" value="" />
          <Field label="Title" name="title" required hint="A short label, such as Nightly sleep and next-day word recall." />
          <TextArea label="Research question" name="prompt" required rows={4} />
          <TextArea
            label="Mechanism"
            name="mechanism"
            required
            rows={3}
            hint="The because clause. Example: a longer sleep bout leaves more time for consolidation of newly learned words."
          />
          <Field label="Discipline" name="discipline" hint="Cognitive science, agronomy, education, and so on." />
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
