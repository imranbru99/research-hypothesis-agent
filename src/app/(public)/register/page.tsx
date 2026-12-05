import type { Metadata } from "next";
import Link from "next/link";
import { ActionForm } from "@/components/action-form";
import { Field } from "@/components/ui";
import { register } from "@/server/auth-actions";

export const metadata: Metadata = { title: "Create account" };

export default function RegisterPage() {
  return (
    <div className="mx-auto grid max-w-xl gap-6 px-4 py-12">
      <div>
        <p className="eyebrow">Register</p>
        <h1 className="mt-2 text-5xl">Start a researcher notebook</h1>
        <p className="mt-3 text-muted">
          New accounts receive the USER role. An admin can promote a colleague later.{" "}
          <Link className="link" href="/login">
            Already have an account?
          </Link>
        </p>
      </div>
      <div className="card">
        <ActionForm action={register} submitLabel="Create account">
          <Field label="Name" name="name" required autoComplete="name" />
          <Field label="Affiliation" name="affiliation" hint="Lab, course, or office. Optional." />
          <Field label="Email" name="email" type="email" required autoComplete="email" />
          <Field label="Password" name="password" type="password" required autoComplete="new-password" hint="At least 8 characters." />
        </ActionForm>
      </div>
    </div>
  );
}
