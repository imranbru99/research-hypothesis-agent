import { notFound } from "next/navigation";
import { requireActor } from "@/lib/actor";
import { prisma } from "@/lib/prisma";
import { readQuery } from "@/lib/query";
import { QueryBanner } from "@/components/ui";
import { QuestionPanel } from "@/components/question-panel";
import { JOB_HYPOTHESIS_DRAFT } from "@/lib/hypothesis";
import { generatorEnabled } from "@/lib/settings";

export default async function QuestionDetailPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const actor = await requireActor();
  const { id } = await params;
  const query = await readQuery(searchParams);
  const question = await prisma.studyQuestion.findFirst({
    where: { id, userId: actor.id },
    include: {
      user: { select: { name: true, email: true } },
      variables: { orderBy: { createdAt: "asc" } },
      sources: { orderBy: { year: "desc" } },
      hypotheses: { orderBy: { createdAt: "desc" } },
    },
  });
  if (!question) notFound();
  const [enabled, pending] = await Promise.all([
    generatorEnabled(),
    prisma.job.findMany({ where: { type: JOB_HYPOTHESIS_DRAFT, status: { in: ["PENDING", "RUNNING"] } } }),
  ]);
  const queued = pending.some((job) => {
    try {
      return (JSON.parse(job.payload) as { questionId?: string }).questionId === question.id;
    } catch {
      return false;
    }
  });
  return (
    <div>
      <QueryBanner error={query.error} notice={query.notice} />
      <QuestionPanel
        question={question}
        returnTo={`/notebook/questions/${question.id}`}
        hypothesisBase="/notebook/hypotheses"
        sourceBase="/notebook/sources"
        listHref="/notebook/questions"
        generatorOn={enabled}
        queued={queued}
      />
    </div>
  );
}
