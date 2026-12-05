import Link from "next/link";
import { requireActor } from "@/lib/actor";
import { prisma } from "@/lib/prisma";
import { readQuery } from "@/lib/query";
import { Empty, PAGE_SIZE, PageIntro, Pager, QueryBanner, SearchForm, StatusPill } from "@/components/ui";

const statuses = [
  { value: "", label: "Any status" },
  { value: "DRAFT", label: "Draft" },
  { value: "ACCEPTED", label: "Accepted" },
  { value: "REJECTED", label: "Rejected" },
];

export default async function HypothesesPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const actor = await requireActor();
  const query = await readQuery(searchParams);
  const status = statuses.some((item) => item.value === query.status) ? query.status : "";
  const where = {
    userId: actor.id,
    ...(status ? { status } : {}),
    ...(query.q ? { text: { contains: query.q } } : {}),
  };
  const [total, rows] = await Promise.all([
    prisma.hypothesis.count({ where }),
    prisma.hypothesis.findMany({
      where,
      orderBy: { updatedAt: "desc" },
      skip: (query.page - 1) * PAGE_SIZE,
      take: PAGE_SIZE,
      include: { question: { select: { title: true } }, _count: { select: { sources: true } } },
    }),
  ]);
  return (
    <div>
      <PageIntro
        eyebrow="Hypotheses"
        title="Drafts you can keep or set aside"
        lede="Accept means the sentence stays in the notebook. It does not mean the claim is shown."
      />
      <QueryBanner error={query.error} notice={query.notice} />
      <SearchForm pathname="/notebook/hypotheses" q={query.q} placeholder="Sentence text" status={status} statuses={statuses} />
      {rows.length === 0 ? (
        <Empty
          title="No hypotheses in this filter"
          body="Queue a draft from a question, then run the job. The sleep and soil examples are seeded for the researcher account."
          href="/notebook/questions"
          action="Open questions"
        />
      ) : (
        <div className="grid gap-3">
          {rows.map((row) => (
            <article key={row.id} className="card">
              <div className="mb-2 flex flex-wrap items-center gap-2">
                <StatusPill value={row.status} />
                <span className="text-sm text-muted">{row.question.title}</span>
                <span className="text-sm text-muted">{row._count.sources} sources</span>
              </div>
              <Link className="link" href={`/notebook/hypotheses/${row.id}`}>
                {row.text}
              </Link>
            </article>
          ))}
        </div>
      )}
      <Pager page={query.page} total={total} pathname="/notebook/hypotheses" params={{ q: query.q, status }} />
    </div>
  );
}
