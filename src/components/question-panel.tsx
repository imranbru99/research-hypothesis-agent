import Link from "next/link";
import { ActionForm } from "@/components/action-form";
import { ConfirmSubmit } from "@/components/confirm-submit";
import { Field, SelectField, StatusPill, TextArea } from "@/components/ui";
import { formatWhen } from "@/lib/format";
import {
  DEPENDENT_DIRECTIONS,
  INDEPENDENT_DIRECTIONS,
  QUESTION_STATUSES,
  assembleHypothesis,
} from "@/lib/hypothesis";
import { labelize } from "@/lib/text";
import {
  createVariable,
  deleteQuestion,
  deleteVariable,
  queueHypothesisDraft,
  updateQuestion,
  updateVariable,
} from "@/server/notebook-actions";

type VariableRow = { id: string; role: string; name: string; direction: string };
type SourceRow = { id: string; title: string; year: number };
type HypothesisRow = { id: string; text: string; status: string; revised: boolean; createdAt: Date };

export type QuestionPanelData = {
  id: string;
  title: string;
  prompt: string;
  mechanism: string;
  discipline: string;
  status: string;
  updatedAt: Date;
  user: { name: string; email: string };
  variables: VariableRow[];
  sources: SourceRow[];
  hypotheses: HypothesisRow[];
};

const directionChoices = [
  ...INDEPENDENT_DIRECTIONS.map((value) => ({ value, label: `If independent: ${value}` })),
  ...DEPENDENT_DIRECTIONS.map((value) => ({ value, label: `Dependent will: ${value}` })),
];

export function QuestionPanel({
  question,
  returnTo,
  hypothesisBase,
  sourceBase,
  listHref,
  generatorOn,
  queued,
}: {
  question: QuestionPanelData;
  returnTo: string;
  hypothesisBase: string;
  sourceBase: string;
  listHref: string;
  generatorOn: boolean;
  queued: boolean;
}) {
  const preview = assembleHypothesis(question.mechanism, question.variables);
  return (
    <div className="grid gap-6">
      <div className="flex flex-wrap items-center gap-2 text-sm">
        <Link className="link" href={listHref}>
          All questions
        </Link>
        <StatusPill value={question.status} />
        <span className="text-muted">
          {question.user.name} · updated {formatWhen(question.updatedAt)}
        </span>
      </div>

      <section className="card">
        <p className="eyebrow">{question.discipline || "Unsorted discipline"}</p>
        <h1 className="mt-1 text-4xl">{question.title}</h1>
        <p className="mt-3 text-lg">{question.prompt}</p>
        <p className="mt-3 text-muted">Because {question.mechanism.replace(/[.\s]+$/g, "")}.</p>
      </section>

      <section className="card">
        <h2 className="text-2xl">Draft preview</h2>
        <p className="mt-2 text-sm text-muted">
          This sentence is assembled from the stored fields. It is not saved until the HYPOTHESIS_DRAFT job runs.
          {generatorOn ? " The generator is on." : " The generator is off, so a new job will not write a draft."}
        </p>
        {"text" in preview ? (
          <p className="sentence mt-4">{preview.text}</p>
        ) : (
          <p className="banner banner-error mt-4" role="status">
            {preview.error}
          </p>
        )}
        <div className="mt-4">
          {queued ? (
            <p className="text-sm text-muted">A draft job for this question is already queued.</p>
          ) : (
            <ActionForm action={queueHypothesisDraft} submitLabel="Queue hypothesis draft" pendingLabel="Queuing…">
              <input type="hidden" name="questionId" value={question.id} />
              <input type="hidden" name="returnTo" value={returnTo} />
              <p className="text-sm text-muted">
                Queues the job only. Run it from Admin → Jobs, or with npm run jobs. The bench does not call a paid model.
              </p>
            </ActionForm>
          )}
        </div>
      </section>

      <section className="grid gap-4">
        <h2 className="text-2xl">Variables</h2>
        {question.variables.length === 0 ? (
          <p className="text-muted">Add one independent variable and one dependent variable before you queue a draft.</p>
        ) : (
          question.variables.map((variable) => (
            <div key={variable.id} className="card grid gap-4">
              <div className="flex items-center justify-between gap-2">
                <StatusPill value={variable.role} />
                <form action={deleteVariable}>
                  <input type="hidden" name="id" value={variable.id} />
                  <input type="hidden" name="returnTo" value={returnTo} />
                  <ConfirmSubmit label="Remove" confirm={`Remove ${variable.name}?`} />
                </form>
              </div>
              <ActionForm action={updateVariable} submitLabel="Save variable" secondary>
                <input type="hidden" name="id" value={variable.id} />
                <input type="hidden" name="returnTo" value={returnTo} />
                <SelectField
                  idPrefix={variable.id}
                  label="Role"
                  name="role"
                  defaultValue={variable.role}
                  options={[
                    { value: "INDEPENDENT", label: "Independent" },
                    { value: "DEPENDENT", label: "Dependent" },
                  ]}
                />
                <Field idPrefix={variable.id} label="Name" name="name" defaultValue={variable.name} required />
                <SelectField
                  idPrefix={variable.id}
                  label="Direction"
                  name="direction"
                  defaultValue={variable.direction}
                  options={directionChoices}
                  hint="Independent directions fit after the name. Dependent directions fit after will."
                />
              </ActionForm>
            </div>
          ))
        )}
        <div className="card">
          <h3 className="text-xl">Add a variable</h3>
          <div className="mt-3">
            <ActionForm action={createVariable} submitLabel="Add variable">
              <input type="hidden" name="questionId" value={question.id} />
              <input type="hidden" name="returnTo" value={returnTo} />
              <SelectField
                idPrefix={`new-${question.id}`}
                label="Role"
                name="role"
                defaultValue="INDEPENDENT"
                options={[
                  { value: "INDEPENDENT", label: "Independent" },
                  { value: "DEPENDENT", label: "Dependent" },
                ]}
              />
              <Field idPrefix={`new-${question.id}`} label="Name" name="name" required hint="Example: morning commute time" />
              <SelectField
                idPrefix={`new-${question.id}`}
                label="Direction"
                name="direction"
                defaultValue="increases"
                options={directionChoices}
              />
            </ActionForm>
          </div>
        </div>
      </section>

      <section className="card">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-2xl">Sources on this question</h2>
          <Link className="btn btn-ghost btn-small" href={`${sourceBase}/new?questionId=${question.id}`}>
            Add source
          </Link>
        </div>
        {question.sources.length === 0 ? (
          <p className="mt-3 text-muted">No source is linked yet. A source is a title, a year, and a note you wrote.</p>
        ) : (
          <ul className="mt-3 grid gap-2">
            {question.sources.map((source) => (
              <li key={source.id}>
                <Link className="link" href={`${sourceBase}/${source.id}`}>
                  {source.title}
                </Link>
                <span className="text-muted"> · {source.year}</span>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="card">
        <h2 className="text-2xl">Hypotheses</h2>
        {question.hypotheses.length === 0 ? (
          <p className="mt-3 text-muted">None saved yet. Queue a draft, then run the job.</p>
        ) : (
          <ul className="mt-3 grid gap-3">
            {question.hypotheses.map((item) => (
              <li key={item.id} className="border-b border-line pb-3">
                <div className="mb-1 flex flex-wrap items-center gap-2">
                  <StatusPill value={item.status} />
                  {item.revised ? <span className="text-xs text-muted">Edited after assembly</span> : null}
                </div>
                <Link className="link" href={`${hypothesisBase}/${item.id}`}>
                  {item.text}
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>

      <details className="card">
        <summary className="cursor-pointer text-xl font-serif">Edit question</summary>
        <div className="mt-4">
          <ActionForm action={updateQuestion} submitLabel="Save question">
            <input type="hidden" name="id" value={question.id} />
            <input type="hidden" name="returnTo" value={returnTo} />
            <Field label="Title" name="title" defaultValue={question.title} required />
            <TextArea label="Research question" name="prompt" defaultValue={question.prompt} required rows={4} />
            <TextArea
              label="Mechanism"
              name="mechanism"
              defaultValue={question.mechanism}
              required
              rows={3}
              hint="This becomes the because clause. Write the link in your own words."
            />
            <Field label="Discipline" name="discipline" defaultValue={question.discipline} hint="Example: Agronomy" />
            <SelectField
              label="Status"
              name="status"
              defaultValue={question.status}
              options={QUESTION_STATUSES.map((value) => ({ value, label: labelize(value) }))}
            />
          </ActionForm>
        </div>
      </details>

      <form action={deleteQuestion}>
        <input type="hidden" name="id" value={question.id} />
        <input type="hidden" name="returnTo" value={listHref} />
        <ConfirmSubmit
          label="Delete question"
          confirm="Delete this question, its variables, and its hypotheses? Sources stay in the library."
          className="btn btn-danger"
        />
      </form>
    </div>
  );
}
