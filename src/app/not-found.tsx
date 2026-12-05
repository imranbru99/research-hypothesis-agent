import Link from "next/link";

export default function NotFound() {
  return (
    <main id="main" className="mx-auto grid max-w-xl flex-1 content-center gap-4 px-4 py-20">
      <p className="eyebrow">Missing</p>
      <h1 className="text-5xl">That page is not on the bench.</h1>
      <p className="text-muted">Check the address, or go back to the public site or your notebook.</p>
      <div className="flex gap-2">
        <Link className="btn btn-primary" href="/">
          Home
        </Link>
        <Link className="btn btn-ghost" href="/notebook">
          Notebook
        </Link>
      </div>
    </main>
  );
}
