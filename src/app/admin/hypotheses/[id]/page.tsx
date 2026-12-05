import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { requirePermission } from "@/lib/actor";
import { readQuery } from "@/lib/query";
import { QueryBanner } from "@/components/ui";
import { HypothesisPanel } from "@/components/hypothesis-panel";

export default async function AdminHypothesisPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  await requirePermission("admin.access");
  const { id } = await params;
  const query = await readQuery(searchParams);
  const hypothesis = await prisma.hypothesis.findUnique({
    where: { id },
    include: {
      question: { select: { id: true, title: true } },
      user: { select: { name: true } },
      sources: { select: { sourceId: true } },
    },
  });
  if (!hypothesis) notFound();
  const library = await prisma.source.findMany({
    where: { userId: hypothesis.userId },
    orderBy: { title: "asc" },
    select: { id: true, title: true, year: true },
  });
  return (
    <div>
      <QueryBanner error={query.error} notice={query.notice} />
      <HypothesisPanel
        hypothesis={hypothesis}
        library={library}
        returnTo={`/admin/hypotheses/${hypothesis.id}`}
        questionHref={`/admin/questions/${hypothesis.question.id}`}
        listHref="/admin/hypotheses"
      />
    </div>
  );
}
