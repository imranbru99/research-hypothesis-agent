import type { Metadata } from "next";

export const metadata: Metadata = { title: "Privacy" };

export default function PrivacyPage() {
  return (
    <article className="mx-auto grid max-w-3xl gap-4 px-4 py-12">
      <p className="eyebrow">Privacy</p>
      <h1 className="text-5xl">What this demo stores</h1>
      <p>
        Accounts, questions, variables, sources, hypotheses, notices, and the audit log live in a SQLite file on the machine
        running the app. Passwords are hashed with bcrypt. The session is an httpOnly cookie signed with JWT and is not
        readable by page scripts.
      </p>
      <p>
        Contact messages store the name, email, subject, and message you submit. The bench does not sell that list and does
        not send it to an advertising network. There is no paid model request, so question text is not forwarded to an
        external generator.
      </p>
      <p>
        Notebook rows are visible to their owner, and to staff and admins who hold admin access. Delete an account only if
        you are an admin. Deleting an account removes that person’s questions, sources, and hypotheses.
      </p>
      <p>Support mail for this demo is hello@hypothesis.test. Replace it in lab settings before you share a deployment.</p>
    </article>
  );
}
