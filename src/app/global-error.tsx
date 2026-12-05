"use client";

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <html lang="en">
      <body style={{ fontFamily: "Georgia, serif", background: "#f6f1e7", color: "#1b2430", margin: 0 }}>
        <main id="main" style={{ maxWidth: 640, margin: "10vh auto", padding: 24 }}>
          <p style={{ letterSpacing: "0.14em", textTransform: "uppercase", color: "#8a5a12" }}>Hypothesis Bench</p>
          <h1 style={{ fontSize: 40 }}>The bench hit a serious error.</h1>
          <p>Refresh the page. If it keeps failing, the database file or the session secret may be missing.</p>
          {error.digest ? <p>Reference {error.digest}</p> : null}
          <button
            type="button"
            onClick={reset}
            style={{ marginTop: 16, padding: "10px 16px", borderRadius: 999, background: "#1e4d5c", color: "#f4fffc", border: 0 }}
          >
            Try again
          </button>
        </main>
      </body>
    </html>
  );
}
