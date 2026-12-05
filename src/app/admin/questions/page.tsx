import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { readQuery } from "@/lib/query";
import { requirePermission } from "@/lib/actor";
import { Empty, PAGE_SIZE, PageIntro, Pager, QueryBanner, SearchForm, StatusPill } from "@/components/ui";

export default async function AdminQuestionsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  await requirePermission("admin.access");
  const query = await readQuery(searchParams);
  const where = query.q
    ? {
        OR: [
          { title: { contains: query.q } },
          { prompt: { contains: query.q } },
          { discipline: { contains: query.q } },
          { user: { email: { contains: query.q } } },
        ],
      }
    : {};
  const [total, rows] = await Promise.all([
    prisma.studyQuestion.count({ where }),
    prisma.studyQuestion.findMany({
      where,
      orderBy: { updatedAt: "desc" },
      skip: (query.page - 1) * PAGE_SIZE,
      take: PAGE_SIZE,
      include: { user: { select: { email: true } }, _count: { select: { variables: true, hypotheses: true } } },
    }),
  ]);
  return (
    <div>
      <PageIntro
        eyebrow="Questions"
        title="Every study question"
        actions={
          <Link className="btn btn-primary" href="/admin/questions/new">
            New question
          </Link>
        }
      />
      <QueryBanner error={query.error} notice={query.notice} />
      <SearchForm pathname="/admin/questions" q={query.q} placeholder="Title, discipline, or owner email" />
      {rows.length === 0 ? (
        <Empty title="No questions" body="The notebooks are empty for this filter." href="/admin/questions/new" action="New question" />
      ) : (
        <div className="table-wrap card">
          <table className="data">
            <thead>
              <tr>
                <th>Title</th>
                <th>Owner</th>
                <th>Status</th>
                <th>Variables</th>
                <th>Hypotheses</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((row) => (
                <tr key={row.id}>
                  <td>
                    <Link className="link" href={`/admin/questions/${row.id}`}>
                      {row.title}
                    </Link>
                  </td>
                  <td>{row.user.email}</td>
                  <td>
                    <StatusPill value={row.status} />
                  </td>
                  <td>{row._count.variables}</td>
                  <td>{row._count.hypotheses}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <Pager page={query.page} total={total} pathname="/admin/questions" params={{ q: query.q }} />
    </div>
  );
}
