import type { Metadata } from "next";
import Link from "next/link";
import { ActionForm } from "@/components/action-form";
import { Field } from "@/components/ui";
import { login } from "@/server/auth-actions";

export const metadata: Metadata = { title: "Sign in" };

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string; error?: string }>;
}) {
  const query = await searchParams;
  const next = query.next ?? "";
  return (
    <div className="mx-auto grid max-w-xl gap-6 px-4 py-12">
      <div>
        <p className="eyebrow">Sign in</p>
        <h1 className="mt-2 text-5xl">Return to the bench</h1>
        <p className="mt-3 text-muted">
          Researchers land in the notebook. Staff and admins land in the console.{" "}
          <Link className="link" href="/register">
            Create a researcher account
          </Link>
          .
        </p>
      </div>
      <div className="card">
        <ActionForm action={login} submitLabel="Sign in">
          <input type="hidden" name="next" value={next} />
          <Field label="Email" name="email" type="email" required autoComplete="username" />
          <Field label="Password" name="password" type="password" required autoComplete="current-password" />
        </ActionForm>
      </div>
      <div className="card text-sm">
        <h2 className="text-xl">Seeded local accounts</h2>
        <ul className="mt-3 grid gap-2 text-muted">
          <li>admin@hypothesis.test / Admin12345!</li>
          <li>staff@hypothesis.test / Staff12345!</li>
          <li>user@hypothesis.test / User12345!</li>
        </ul>
      </div>
    </div>
  );
}
