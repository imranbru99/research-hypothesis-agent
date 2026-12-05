import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { hasPermission, requirePermission } from "@/lib/actor";
import { ForbiddenNote, PageIntro } from "@/components/ui";

export default async function ExportPage() {
  const actor = await requirePermission("admin.access");
  if (!hasPermission(actor, "export.csv")) return <ForbiddenNote permission="export.csv" />;
  const [questions, hypotheses] = await Promise.all([
    prisma.studyQuestion.count(),
    prisma.hypothesis.count(),
  ]);
  return (
    <div>
      <PageIntro
        eyebrow="Export"
        title="CSV downloads"
        lede="Files include the stored text. Cells that start with a formula character are prefixed so a spreadsheet does not execute them."
      />
      <div className="grid gap-4 md:grid-cols-2">
        <article className="card">
          <h2 className="text-2xl">Questions</h2>
          <p className="mt-2 text-muted">{questions} rows, with owner email, mechanism, and counts.</p>
          <Link className="btn btn-primary mt-4" href="/admin/export/questions">
            Download questions.csv
          </Link>
        </article>
        <article className="card">
          <h2 className="text-2xl">Hypotheses</h2>
          <p className="mt-2 text-muted">{hypotheses} rows, with status, sentence, question, and owner.</p>
          <Link className="btn btn-primary mt-4" href="/admin/export/hypotheses">
            Download hypotheses.csv
          </Link>
        </article>
      </div>
    </div>
  );
}
