import { prisma } from "@/lib/prisma";
import { hasPermission, requirePermission } from "@/lib/actor";
import { readQuery } from "@/lib/query";
import { formatWhen } from "@/lib/format";
import { PageIntro, QueryBanner, StatusPill } from "@/components/ui";
import { runJobs } from "@/server/admin-actions";

export default async function JobsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const actor = await requirePermission("jobs.read");
  const query = await readQuery(searchParams);
  const jobs = await prisma.job.findMany({
    orderBy: { createdAt: "desc" },
    take: 40,
    include: { user: { select: { email: true } } },
  });
  return (
    <div>
      <PageIntro
        eyebrow="Jobs"
        title="Hypothesis draft queue"
        lede="HYPOTHESIS_DRAFT reads the question’s variables and mechanism, then saves one sentence. The same worker runs from npm run jobs."
        actions={
          hasPermission(actor, "jobs.run") ? (
            <form action={runJobs}>
              <button className="btn btn-primary" type="submit">
                Run pending jobs
              </button>
            </form>
          ) : null
        }
      />
      <QueryBanner error={query.error} notice={query.notice} />
      <div className="table-wrap card">
        <table className="data">
          <thead>
            <tr>
              <th>Type</th>
              <th>Status</th>
              <th>Attempts</th>
              <th>Queued by</th>
              <th>When</th>
              <th>Error</th>
            </tr>
          </thead>
          <tbody>
            {jobs.map((job) => (
              <tr key={job.id}>
                <td>
                  {job.type}
                  <span className="block max-w-xs truncate text-xs text-muted">{job.payload}</span>
                </td>
                <td>
                  <StatusPill value={job.status} />
                </td>
                <td>{job.attempts}</td>
                <td>{job.user?.email ?? "—"}</td>
                <td>{formatWhen(job.createdAt)}</td>
                <td>{job.lastError}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
