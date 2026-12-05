import { prisma } from "@/lib/prisma";
import { requirePermission } from "@/lib/actor";
import { readQuery } from "@/lib/query";
import { formatWhen } from "@/lib/format";
import { PAGE_SIZE, PageIntro, Pager, QueryBanner, SearchForm } from "@/components/ui";

export default async function AuditPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  await requirePermission("audit.read");
  const query = await readQuery(searchParams);
  const where = query.q
    ? { OR: [{ action: { contains: query.q } }, { entity: { contains: query.q } }, { meta: { contains: query.q } }] }
    : {};
  const [total, rows] = await Promise.all([
    prisma.auditLog.count({ where }),
    prisma.auditLog.findMany({
      where,
      orderBy: { createdAt: "desc" },
      skip: (query.page - 1) * PAGE_SIZE,
      take: PAGE_SIZE,
      include: { user: { select: { email: true } } },
    }),
  ]);
  return (
    <div>
      <PageIntro eyebrow="Audit" title="What changed" lede="The log is append-only. Sign-ins, drafts, and role edits are recorded here." />
      <QueryBanner error={query.error} notice={query.notice} />
      <SearchForm pathname="/admin/audit" q={query.q} placeholder="Action, entity, or note" />
      <div className="table-wrap card">
        <table className="data">
          <thead>
            <tr>
              <th>When</th>
              <th>Who</th>
              <th>Action</th>
              <th>Entity</th>
              <th>Note</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr key={row.id}>
                <td>{formatWhen(row.createdAt)}</td>
                <td>{row.user?.email ?? "System"}</td>
                <td>{row.action}</td>
                <td>
                  {row.entity}
                  {row.entityId ? <span className="block text-xs text-muted">{row.entityId}</span> : null}
                </td>
                <td>{row.meta}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <Pager page={query.page} total={total} pathname="/admin/audit" params={{ q: query.q }} />
    </div>
  );
}
