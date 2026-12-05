import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { requirePermission } from "@/lib/actor";
import { readQuery } from "@/lib/query";
import { Empty, PAGE_SIZE, PageIntro, Pager, QueryBanner, SearchForm, StatusPill } from "@/components/ui";

const statuses = [
  { value: "", label: "Any status" },
  { value: "DRAFT", label: "Draft" },
  { value: "ACCEPTED", label: "Accepted" },
  { value: "REJECTED", label: "Rejected" },
];

export default async function AdminHypothesesPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  await requirePermission("admin.access");
  const query = await readQuery(searchParams);
  const status = statuses.some((item) => item.value === query.status) ? query.status : "";
  const where = {
    ...(status ? { status } : {}),
    ...(query.q ? { OR: [{ text: { contains: query.q } }, { user: { email: { contains: query.q } } }] } : {}),
  };
  const [total, rows] = await Promise.all([
    prisma.hypothesis.count({ where }),
    prisma.hypothesis.findMany({
      where,
      orderBy: { updatedAt: "desc" },
      skip: (query.page - 1) * PAGE_SIZE,
      take: PAGE_SIZE,
      include: { user: { select: { email: true } }, question: { select: { title: true } } },
    }),
  ]);
  return (
    <div>
      <PageIntro eyebrow="Hypotheses" title="Every drafted sentence" />
      <QueryBanner error={query.error} notice={query.notice} />
      <SearchForm pathname="/admin/hypotheses" q={query.q} placeholder="Sentence or owner email" status={status} statuses={statuses} />
      {rows.length === 0 ? (
        <Empty title="No hypotheses" body="Run the draft job after a question has both variables." href="/admin/jobs" action="Open jobs" />
      ) : (
        <div className="grid gap-3">
          {rows.map((row) => (
            <article key={row.id} className="card">
              <div className="mb-2 flex flex-wrap gap-2 text-sm text-muted">
                <StatusPill value={row.status} />
                <span>{row.user.email}</span>
                <span>{row.question.title}</span>
              </div>
              <Link className="link" href={`/admin/hypotheses/${row.id}`}>
                {row.text}
              </Link>
            </article>
          ))}
        </div>
      )}
      <Pager page={query.page} total={total} pathname="/admin/hypotheses" params={{ q: query.q, status }} />
    </div>
  );
}
