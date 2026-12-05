import type { Metadata } from "next";

export const metadata: Metadata = { title: "About" };

export default function AboutPage() {
  return (
    <article className="mx-auto grid max-w-3xl gap-4 px-4 py-12">
      <p className="eyebrow">About</p>
      <h1 className="text-5xl">A bench for people who already have a question.</h1>
      <p>
        Researchers keep the notebook. Principal investigators and lab staff review drafts, run the job queue, and read the
        audit trail. Admins assign roles and can delete accounts. Staff cannot edit roles or delete users.
      </p>
      <p>
        The product is a record-keeping aid. You type the independent variable, the dependent variable, the direction, and
        the mechanism. The HYPOTHESIS_DRAFT job places those strings into a fixed sentence. Nothing is fetched from a paid model.
      </p>
      <h2 className="text-3xl">What stays out of the bench</h2>
      <p>
        Ordinary science is welcome, including classroom studies of attention, agronomy plots, and memory drills. The bench
        does not produce pathogen designs, weapon content, or biology wet-lab protocols. If you need a method, write it in
        your own lab system. This notebook only keeps the claim you are willing to state.
      </p>
      <h2 className="text-3xl">Who signs in</h2>
      <ul className="grid gap-2 text-muted">
        <li>Researchers use the notebook at /notebook.</li>
        <li>Staff and admins use the console at /admin, and they still have a personal notebook.</li>
        <li>Permissions live in the database, so a role change takes effect without a new code deploy.</li>
      </ul>
    </article>
  );
}
