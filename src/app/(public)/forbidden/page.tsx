import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = { title: "Forbidden", robots: { index: false, follow: false } };

export default function ForbiddenPage() {
  return (
    <div className="mx-auto max-w-xl px-4 py-20">
      <p className="eyebrow">Access</p>
      <h1 className="mt-2 text-5xl">That area is closed for this role.</h1>
      <p className="mt-4 text-muted">
        The notebook and the admin console check permissions stored on your role. A researcher account does not open the
        admin console. Staff can open it, except role editing and account deletion.
      </p>
      <div className="mt-6 flex gap-2">
        <Link className="btn btn-primary" href="/notebook">
          Notebook
        </Link>
        <Link className="btn btn-ghost" href="/">
          Home
        </Link>
      </div>
    </div>
  );
}
