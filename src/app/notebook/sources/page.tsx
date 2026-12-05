import Link from "next/link";
import { requireActor } from "@/lib/actor";
import { prisma } from "@/lib/prisma";
import { readQuery } from "@/lib/query";
import { Empty, PAGE_SIZE, PageIntro, Pager, QueryBanner, SearchForm } from "@/components/ui";

export default async function SourcesPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const actor = await requireActor();
  const query = await readQuery(searchParams);
  const where = {
    userId: actor.id,
    ...(query.q
      ? { OR: [{ title: { contains: query.q } }, { note: { contains: query.q } }] }
      : {}),
  };
  const [total, rows] = await Promise.all([
    prisma.source.count({ where }),
    prisma.source.findMany({
      where,
      orderBy: { year: "desc" },
      skip: (query.page - 1) * PAGE_SIZE,
      take: PAGE_SIZE,
      include: { question: { select: { title: true } } },
    }),
  ]);
  return (
    <div>
      <PageIntro
        eyebrow="Sources"
        title="Source notes"
        lede="A source is a title, a year, and the note you want the hypothesis to point at."
        actions={
          <Link className="btn btn-primary" href="/notebook/sources/new">
            New source
          </Link>
        }
      />
      <QueryBanner error={query.error} notice={query.notice} />
      <SearchForm pathname="/notebook/sources" q={query.q} placeholder="Title or note" />
      {rows.length === 0 ? (
        <Empty title="No sources yet" body="Add the diary, plot sheet, or recall log you are actually using." href="/notebook/sources/new" action="New source" />
      ) : (
        <div className="table-wrap card">
          <table className="data">
            <thead>
              <tr>
                <th>Title</th>
                <th>Year</th>
                <th>Question</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((row) => (
                <tr key={row.id}>
                  <td>
                    <Link className="link" href={`/notebook/sources/${row.id}`}>
                      {row.title}
                    </Link>
                  </td>
                  <td>{row.year}</td>
                  <td>{row.question?.title ?? "Library only"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <Pager page={query.page} total={total} pathname="/notebook/sources" params={{ q: query.q }} />
    </div>
  );
}
