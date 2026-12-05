import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = { title: "Server error", robots: { index: false, follow: false } };

export default function ServerErrorPage() {
  return (
    <div className="mx-auto max-w-xl px-4 py-20">
      <p className="eyebrow">Server error</p>
      <h1 className="mt-2 text-5xl">The bench could not finish that request.</h1>
      <p className="mt-4 text-muted">
        This page is the designed stop when a render fails. A thrown error in the app uses the same explanation plus a retry
        button. Check that the database file exists and that JWT_SECRET is set, then try the notebook again.
      </p>
      <Link className="btn btn-primary mt-6" href="/">
        Home
      </Link>
    </div>
  );
}
