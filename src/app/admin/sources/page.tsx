import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { requirePermission } from "@/lib/actor";
import { readQuery } from "@/lib/query";
import { Empty, PAGE_SIZE, PageIntro, Pager, QueryBanner, SearchForm } from "@/components/ui";

export default async function AdminSourcesPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  await requirePermission("admin.access");
  const query = await readQuery(searchParams);
  const where = query.q
    ? { OR: [{ title: { contains: query.q } }, { note: { contains: query.q } }, { user: { email: { contains: query.q } } }] }
    : {};
  const [total, rows] = await Promise.all([
    prisma.source.count({ where }),
    prisma.source.findMany({
      where,
      orderBy: { updatedAt: "desc" },
      skip: (query.page - 1) * PAGE_SIZE,
      take: PAGE_SIZE,
      include: { user: { select: { email: true } }, question: { select: { title: true } } },
    }),
  ]);
  return (
    <div>
      <PageIntro
        eyebrow="Sources"
        title="Source library"
        actions={
          <Link className="btn btn-primary" href="/admin/sources/new">
            New source
          </Link>
        }
      />
      <QueryBanner error={query.error} notice={query.notice} />
      <SearchForm pathname="/admin/sources" q={query.q} placeholder="Title, note, or owner" />
      {rows.length === 0 ? (
        <Empty title="No sources" body="Add a title, year, and note." href="/admin/sources/new" action="New source" />
      ) : (
        <div className="table-wrap card">
          <table className="data">
            <thead>
              <tr>
                <th>Title</th>
                <th>Year</th>
                <th>Owner</th>
                <th>Question</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((row) => (
                <tr key={row.id}>
                  <td>
                    <Link className="link" href={`/admin/sources/${row.id}`}>
                      {row.title}
                    </Link>
                  </td>
                  <td>{row.year}</td>
                  <td>{row.user.email}</td>
                  <td>{row.question?.title ?? "Library only"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <Pager page={query.page} total={total} pathname="/admin/sources" params={{ q: query.q }} />
    </div>
  );
}
