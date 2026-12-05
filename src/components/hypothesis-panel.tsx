import Link from "next/link";
import { ActionForm } from "@/components/action-form";
import { ConfirmSubmit } from "@/components/confirm-submit";
import { Checkbox, StatusPill, TextArea } from "@/components/ui";
import { formatWhen } from "@/lib/format";
import { HYPOTHESIS_STATUSES } from "@/lib/hypothesis";
import { labelize } from "@/lib/text";
import {
  deleteHypothesis,
  linkHypothesisSources,
  setHypothesisStatus,
  updateHypothesis,
} from "@/server/notebook-actions";

export type HypothesisPanelData = {
  id: string;
  text: string;
  status: string;
  revised: boolean;
  createdAt: Date;
  updatedAt: Date;
  question: { id: string; title: string };
  user: { name: string };
  sources: { sourceId: string }[];
};

export function HypothesisPanel({
  hypothesis,
  library,
  returnTo,
  questionHref,
  listHref,
}: {
  hypothesis: HypothesisPanelData;
  library: { id: string; title: string; year: number }[];
  returnTo: string;
  questionHref: string;
  listHref: string;
}) {
  const linked = new Set(hypothesis.sources.map((row) => row.sourceId));
  return (
    <div className="grid gap-6">
      <div className="flex flex-wrap items-center gap-2 text-sm">
        <Link className="link" href={listHref}>
          All hypotheses
        </Link>
        <StatusPill value={hypothesis.status} />
        {hypothesis.revised ? <span className="text-muted">Edited after the job assembled it</span> : <span className="text-muted">Unedited assembly</span>}
      </div>
      <section className="card">
        <p className="eyebrow">
          <Link className="link" href={questionHref}>
            {hypothesis.question.title}
          </Link>
        </p>
        <h1 className="sentence mt-3">{hypothesis.text}</h1>
        <p className="mt-3 text-sm text-muted">
          {hypothesis.user.name} · saved {formatWhen(hypothesis.createdAt)} · touched {formatWhen(hypothesis.updatedAt)}
        </p>
        <div className="mt-4 flex flex-wrap gap-2">
          {HYPOTHESIS_STATUSES.map((status) => (
            <form key={status} action={setHypothesisStatus}>
              <input type="hidden" name="id" value={hypothesis.id} />
              <input type="hidden" name="status" value={status} />
              <input type="hidden" name="returnTo" value={returnTo} />
              <button className={status === hypothesis.status ? "btn btn-primary btn-small" : "btn btn-ghost btn-small"} type="submit">
                {status === "ACCEPTED" ? "Accept" : status === "REJECTED" ? "Reject" : "Return to draft"}
              </button>
            </form>
          ))}
        </div>
        <p className="mt-3 text-sm text-muted">
          Accepted means you will keep the sentence in the notebook. It does not mean the claim is proven.
        </p>
      </section>

      <section className="card">
        <h2 className="text-2xl">Edit the sentence</h2>
        <div className="mt-3">
          <ActionForm action={updateHypothesis} submitLabel="Save text">
            <input type="hidden" name="id" value={hypothesis.id} />
            <input type="hidden" name="returnTo" value={returnTo} />
            <TextArea label="Hypothesis" name="text" defaultValue={hypothesis.text} required rows={5} />
          </ActionForm>
        </div>
      </section>

      <section className="card">
        <h2 className="text-2xl">Link sources</h2>
        <p className="mt-2 text-sm text-muted">Only sources kept by the same researcher can be attached.</p>
        <div className="mt-3">
          {library.length === 0 ? (
            <p className="text-muted">This researcher has no sources yet.</p>
          ) : (
            <ActionForm action={linkHypothesisSources} submitLabel="Save source links" secondary>
              <input type="hidden" name="id" value={hypothesis.id} />
              <input type="hidden" name="returnTo" value={returnTo} />
              <div className="grid gap-2">
                {library.map((source) => (
                  <Checkbox
                    key={source.id}
                    name="sourceIds"
                    value={source.id}
                    defaultChecked={linked.has(source.id)}
                    label={`${source.title} (${source.year})`}
                  />
                ))}
              </div>
            </ActionForm>
          )}
        </div>
      </section>

      <form action={deleteHypothesis}>
        <input type="hidden" name="id" value={hypothesis.id} />
        <input type="hidden" name="returnTo" value={listHref} />
        <ConfirmSubmit label="Delete hypothesis" confirm="Delete this hypothesis? The question and sources remain." className="btn btn-danger" />
      </form>
      <p className="text-xs text-muted">Status choices: {HYPOTHESIS_STATUSES.map((status) => labelize(status)).join(", ")}.</p>
    </div>
  );
}
