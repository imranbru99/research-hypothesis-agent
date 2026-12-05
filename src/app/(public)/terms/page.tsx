import type { Metadata } from "next";

export const metadata: Metadata = { title: "Terms" };

export default function TermsPage() {
  return (
    <article className="mx-auto grid max-w-3xl gap-4 px-4 py-12">
      <p className="eyebrow">Terms</p>
      <h1 className="text-5xl">Use it as a notebook</h1>
      <p>
        Hypothesis Bench rearranges fields you entered. You are responsible for the questions, mechanisms, and source notes
        you store. An accepted hypothesis is your decision to keep a sentence. It is not evidence, not a publication, and
        not a method.
      </p>
      <p>
        Do not use the bench to plan harm. Ordinary research notes are in scope. The software will not add wet-lab protocols,
        pathogen design, or weapon instructions, and you should not treat a drafted sentence as safety advice.
      </p>
      <p>
        Demo accounts are seeded for local use. Change the JWT secret and the passwords before any shared deployment. The
        pricing page describes plans. This copy of the app does not bill anyone.
      </p>
      <p>If a page fails, use the error screen’s retry action. The public server-error page explains that stop without pretending to be a status-code route.</p>
    </article>
  );
}
