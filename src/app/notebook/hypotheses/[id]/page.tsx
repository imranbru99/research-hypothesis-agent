import { notFound } from "next/navigation";
import { requireActor } from "@/lib/actor";
import { prisma } from "@/lib/prisma";
import { readQuery } from "@/lib/query";
import { QueryBanner } from "@/components/ui";
import { HypothesisPanel } from "@/components/hypothesis-panel";

export default async function HypothesisDetailPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const actor = await requireActor();
  const { id } = await params;
  const query = await readQuery(searchParams);
  const hypothesis = await prisma.hypothesis.findFirst({
    where: { id, userId: actor.id },
    include: {
      question: { select: { id: true, title: true } },
      user: { select: { name: true } },
      sources: { select: { sourceId: true } },
    },
  });
  if (!hypothesis) notFound();
  const library = await prisma.source.findMany({
    where: { userId: actor.id },
    orderBy: { title: "asc" },
    select: { id: true, title: true, year: true },
  });
  return (
    <div>
      <QueryBanner error={query.error} notice={query.notice} />
      <HypothesisPanel
        hypothesis={hypothesis}
        library={library}
        returnTo={`/notebook/hypotheses/${hypothesis.id}`}
        questionHref={`/notebook/questions/${hypothesis.question.id}`}
        listHref="/notebook/hypotheses"
      />
    </div>
  );
}
