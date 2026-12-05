import { prisma } from "./prisma";
import { audit } from "./audit";
import { assembleHypothesis, JOB_HYPOTHESIS_DRAFT } from "./hypothesis";
import { generatorEnabled } from "./settings";

export type JobRunResult = { processed: number; done: number; failed: number };

type DraftPayload = { questionId?: string };

export async function processPendingJobs(): Promise<JobRunResult> {
  const jobs = await prisma.job.findMany({
    where: { status: "PENDING" },
    orderBy: { createdAt: "asc" },
    take: 50,
  });

  let done = 0;
  let failed = 0;

  for (const job of jobs) {
    await prisma.job.update({
      where: { id: job.id },
      data: { status: "RUNNING", startedAt: new Date(), attempts: { increment: 1 } },
    });
    try {
      if (job.type !== JOB_HYPOTHESIS_DRAFT) {
        throw new Error(`Unknown job type ${job.type}`);
      }
      await runHypothesisDraft(job.id, job.payload);
      await prisma.job.update({
        where: { id: job.id },
        data: { status: "DONE", finishedAt: new Date(), lastError: "" },
      });
      done += 1;
    } catch (error) {
      const message = error instanceof Error ? error.message : "Job failed";
      await prisma.job.update({
        where: { id: job.id },
        data: { status: "FAILED", finishedAt: new Date(), lastError: message.slice(0, 500) },
      });
      failed += 1;
    }
  }

  return { processed: jobs.length, done, failed };
}

async function runHypothesisDraft(jobId: string, rawPayload: string) {
  const payload = JSON.parse(rawPayload) as DraftPayload;
  if (!payload.questionId) throw new Error("HYPOTHESIS_DRAFT payload is missing questionId");

  const question = await prisma.studyQuestion.findUnique({
    where: { id: payload.questionId },
    include: { variables: true },
  });
  if (!question) throw new Error("Study question not found");

  const enabled = await generatorEnabled();
  if (!enabled) {
    await prisma.notification.create({
      data: {
        userId: question.userId,
        title: "Hypothesis draft was not written",
        body: `The generator is turned off, so “${question.title}” stayed unchanged.`,
      },
    });
    throw new Error("Hypothesis generator is disabled.");
  }

  const assembled = assembleHypothesis(question.mechanism, question.variables);
  if ("error" in assembled) {
    await prisma.notification.create({
      data: {
        userId: question.userId,
        title: "Hypothesis draft needs more fields",
        body: `${question.title}: ${assembled.error}`,
      },
    });
    throw new Error(assembled.error);
  }

  const hypothesis = await prisma.hypothesis.create({
    data: {
      text: assembled.text,
      status: "DRAFT",
      revised: false,
      questionId: question.id,
      userId: question.userId,
    },
  });

  const questionSources = await prisma.source.findMany({
    where: { questionId: question.id },
    select: { id: true },
  });
  if (questionSources.length) {
    await prisma.hypothesisSource.createMany({
      data: questionSources.map((source) => ({
        hypothesisId: hypothesis.id,
        sourceId: source.id,
      })),
    });
  }

  await prisma.notification.create({
    data: {
      userId: question.userId,
      title: "Hypothesis draft is ready",
      body: assembled.text,
    },
  });
  await audit(question.userId, "hypothesis.draft", "Hypothesis", hypothesis.id, `job:${jobId}`);
}

export async function enqueueHypothesisDraft(questionId: string, userId: string) {
  const pending = await prisma.job.findMany({
    where: { type: JOB_HYPOTHESIS_DRAFT, status: { in: ["PENDING", "RUNNING"] } },
  });
  for (const job of pending) {
    try {
      const payload = JSON.parse(job.payload) as DraftPayload;
      if (payload.questionId === questionId) return { job, created: false };
    } catch {
      // A broken payload should not block a fresh job.
    }
  }
  const job = await prisma.job.create({
    data: {
      type: JOB_HYPOTHESIS_DRAFT,
      payload: JSON.stringify({ questionId }),
      status: "PENDING",
      userId,
    },
  });
  return { job, created: true };
}
