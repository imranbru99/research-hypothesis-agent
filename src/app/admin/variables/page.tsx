import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { requirePermission } from "@/lib/actor";
import { readQuery } from "@/lib/query";
import { Empty, PAGE_SIZE, PageIntro, Pager, QueryBanner, SearchForm, StatusPill } from "@/components/ui";

export default async function AdminVariablesPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  await requirePermission("admin.access");
  const query = await readQuery(searchParams);
  const where = query.q
    ? { OR: [{ name: { contains: query.q } }, { question: { title: { contains: query.q } } }] }
    : {};
  const [total, rows] = await Promise.all([
    prisma.variable.count({ where }),
    prisma.variable.findMany({
      where,
      orderBy: { updatedAt: "desc" },
      skip: (query.page - 1) * PAGE_SIZE,
      take: PAGE_SIZE,
      include: { question: { select: { id: true, title: true, user: { select: { email: true } } } } },
    }),
  ]);
  return (
    <div>
      <PageIntro
        eyebrow="Variables"
        title="Independent and dependent fields"
        lede="Edit a variable from its question. The direction has to match the role or the draft will not assemble."
      />
      <QueryBanner error={query.error} notice={query.notice} />
      <SearchForm pathname="/admin/variables" q={query.q} placeholder="Variable or question" />
      {rows.length === 0 ? (
        <Empty title="No variables" body="Add them on a study question." href="/admin/questions" action="Open questions" />
      ) : (
        <div className="table-wrap card">
          <table className="data">
            <thead>
              <tr>
                <th>Name</th>
                <th>Role</th>
                <th>Direction</th>
                <th>Question</th>
                <th>Owner</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((row) => (
                <tr key={row.id}>
                  <td>
                    <Link className="link" href={`/admin/questions/${row.question.id}`}>
                      {row.name}
                    </Link>
                  </td>
                  <td>
                    <StatusPill value={row.role} />
                  </td>
                  <td>{row.direction}</td>
                  <td>{row.question.title}</td>
                  <td>{row.question.user.email}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <Pager page={query.page} total={total} pathname="/admin/variables" params={{ q: query.q }} />
    </div>
  );
}
