import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { hasPermission, requirePermission } from "@/lib/actor";
import { BarChart } from "@/components/charts";
import { PageIntro } from "@/components/ui";
import { generatorEnabled } from "@/lib/settings";

export default async function AdminHome() {
  const actor = await requirePermission("admin.access");
  const [questions, users, hypotheses, jobs, enabled, disciplines] = await Promise.all([
    prisma.studyQuestion.count(),
    prisma.user.count(),
    prisma.hypothesis.groupBy({ by: ["status"], _count: { _all: true } }),
    prisma.job.groupBy({ by: ["status"], _count: { _all: true } }),
    generatorEnabled(),
    prisma.studyQuestion.groupBy({ by: ["discipline"], _count: { _all: true } }),
  ]);
  const statusPoint = (rows: { status: string; _count: { _all: number } }[], status: string) =>
    rows.find((row) => row.status === status)?._count._all ?? 0;

  return (
    <div>
      <PageIntro
        eyebrow="Admin"
        title="Lab console"
        lede={
          enabled
            ? "The generator is on. Pending HYPOTHESIS_DRAFT jobs write a sentence from stored fields."
            : "The generator is off. Queued drafts will fail until you turn the flag on in settings."
        }
        actions={
          hasPermission(actor, "jobs.run") ? (
            <Link className="btn btn-primary" href="/admin/jobs">
              Job queue
            </Link>
          ) : null
        }
      />
      <div className="grid gap-4 md:grid-cols-4">
        {[
          ["Questions", questions],
          ["Accounts", users],
          ["Drafts", statusPoint(hypotheses, "DRAFT")],
          ["Pending jobs", statusPoint(jobs, "PENDING")],
        ].map(([label, value]) => (
          <article key={String(label)} className="card">
            <p className="text-sm text-muted">{label}</p>
            <p className="font-serif text-4xl">{value}</p>
          </article>
        ))}
      </div>
      <div className="mt-6 grid gap-4 lg:grid-cols-3">
        <BarChart
          title="Hypotheses"
          description="Draft, accepted, and rejected sentences in every notebook."
          points={[
            { label: "Draft", value: statusPoint(hypotheses, "DRAFT") },
            { label: "Accepted", value: statusPoint(hypotheses, "ACCEPTED") },
            { label: "Rejected", value: statusPoint(hypotheses, "REJECTED") },
          ]}
        />
        <BarChart
          title="Questions"
          description="Open study questions grouped by the discipline field."
          points={(disciplines.length ? disciplines : [{ discipline: "None", _count: { _all: 0 } }]).map((row) => ({
            label: (row.discipline || "Unset").slice(0, 12),
            value: row._count._all,
          }))}
        />
        <BarChart
          title="Jobs"
          description="Queue status for HYPOTHESIS_DRAFT and any other stored job."
          points={["PENDING", "RUNNING", "DONE", "FAILED"].map((label) => ({
            label: label.slice(0, 7),
            value: statusPoint(jobs, label),
          }))}
        />
      </div>
    </div>
  );
}
