import Link from "next/link";
import { requireActor } from "@/lib/actor";
import { prisma } from "@/lib/prisma";
import { readQuery } from "@/lib/query";
import { Empty, PAGE_SIZE, PageIntro, Pager, QueryBanner, SearchForm, StatusPill } from "@/components/ui";

export default async function QuestionsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const actor = await requireActor();
  const query = await readQuery(searchParams);
  const where = {
    userId: actor.id,
    ...(query.q
      ? {
          OR: [
            { title: { contains: query.q } },
            { prompt: { contains: query.q } },
            { discipline: { contains: query.q } },
          ],
        }
      : {}),
  };
  const [total, rows] = await Promise.all([
    prisma.studyQuestion.count({ where }),
    prisma.studyQuestion.findMany({
      where,
      orderBy: { updatedAt: "desc" },
      skip: (query.page - 1) * PAGE_SIZE,
      take: PAGE_SIZE,
      include: { _count: { select: { variables: true, hypotheses: true } } },
    }),
  ]);
  return (
    <div>
      <PageIntro
        eyebrow="Questions"
        title="Study questions"
        lede="Each question keeps the mechanism that will become the because clause."
        actions={
          <Link className="btn btn-primary" href="/notebook/questions/new">
            New question
          </Link>
        }
      />
      <QueryBanner error={query.error} notice={query.notice} />
      <SearchForm pathname="/notebook/questions" q={query.q} placeholder="Title, question, or discipline" />
      {rows.length === 0 ? (
        <Empty title="No questions yet" body="Start with one ordinary question you can name variables for." href="/notebook/questions/new" action="New question" />
      ) : (
        <div className="table-wrap card">
          <table className="data">
            <thead>
              <tr>
                <th>Title</th>
                <th>Discipline</th>
                <th>Status</th>
                <th>Variables</th>
                <th>Hypotheses</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((row) => (
                <tr key={row.id}>
                  <td>
                    <Link className="link" href={`/notebook/questions/${row.id}`}>
                      {row.title}
                    </Link>
                  </td>
                  <td>{row.discipline || "—"}</td>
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
      <Pager page={query.page} total={total} pathname="/notebook/questions" params={{ q: query.q }} />
    </div>
  );
}
