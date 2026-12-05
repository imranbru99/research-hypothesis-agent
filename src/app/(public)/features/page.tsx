import type { Metadata } from "next";

export const metadata: Metadata = { title: "Features" };

export default function FeaturesPage() {
  return (
    <article className="mx-auto grid max-w-3xl gap-5 px-4 py-12">
      <p className="eyebrow">Features</p>
      <h1 className="text-5xl">The draft is a sentence, built from your fields.</h1>
      <p>
        If morning commute time increases, sustained focus will decrease, because longer commutes consume attentional
        resources before focused work begins.
      </p>
      <p className="text-muted">
        Independent name, independent direction, dependent name, dependent direction, mechanism. That is the whole generator.
      </p>
      <section className="card">
        <h2 className="text-2xl">Questions</h2>
        <p className="mt-2 text-muted">
          Each question has a title, the question text, a discipline, a status of open or archived, and a mechanism. Archiving
          stops new drafts without deleting the history.
        </p>
      </section>
      <section className="card">
        <h2 className="text-2xl">Variables</h2>
        <p className="mt-2 text-muted">
          Role is independent or dependent. Direction for an independent variable is a verb such as increases. Direction for
          a dependent variable is what follows “will”, such as decrease.
        </p>
      </section>
      <section className="card">
        <h2 className="text-2xl">Sources</h2>
        <p className="mt-2 text-muted">
          Title, year, and a note. Attach a source to a question, then link it to a hypothesis when you decide the sentence
          should carry that reference. The note is yours. The bench does not look up a DOI.
        </p>
      </section>
      <section className="card">
        <h2 className="text-2xl">Jobs and the generator flag</h2>
        <p className="mt-2 text-muted">
          Queue HYPOTHESIS_DRAFT from the question. An admin or staff member runs the queue from the jobs screen, or anyone
          with the database can run npm run jobs. If generatorEnabled is false, the job fails and the researcher gets a notice.
        </p>
      </section>
      <section className="card">
        <h2 className="text-2xl">Review</h2>
        <p className="mt-2 text-muted">
          Accept, edit, or reject. Editing the text marks the hypothesis as revised so you can see it no longer matches the
          assembled sentence. Linked sources stay on the record.
        </p>
      </section>
    </article>
  );
}
