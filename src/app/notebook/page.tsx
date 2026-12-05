import Link from "next/link";
import { requireActor } from "@/lib/actor";
import { prisma } from "@/lib/prisma";
import { PageIntro, StatusPill } from "@/components/ui";
import { generatorEnabled } from "@/lib/settings";

export default async function NotebookHome() {
  const actor = await requireActor();
  const [questions, hypotheses, sources, unread, enabled] = await Promise.all([
    prisma.studyQuestion.count({ where: { userId: actor.id } }),
    prisma.hypothesis.groupBy({ by: ["status"], where: { userId: actor.id }, _count: { _all: true } }),
    prisma.source.count({ where: { userId: actor.id } }),
    prisma.notification.count({ where: { userId: actor.id, read: false } }),
    generatorEnabled(),
  ]);
  const count = (status: string) => hypotheses.find((row) => row.status === status)?._count._all ?? 0;
  const recent = await prisma.hypothesis.findMany({
    where: { userId: actor.id },
    orderBy: { updatedAt: "desc" },
    take: 4,
    include: { question: { select: { title: true } } },
  });

  return (
    <div>
      <PageIntro
        eyebrow="Notebook"
        title={`Hello, ${actor.name}`}
        lede={
          enabled
            ? "The generator is on. Queue a draft from a question that already has both variables and a mechanism."
            : "The generator is off. You can still edit questions and sources. New drafts will not be written until a lab admin turns the flag on."
        }
        actions={
          <Link className="btn btn-primary" href="/notebook/questions/new">
            New question
          </Link>
        }
      />
      <div className="grid gap-4 md:grid-cols-4">
        {[
          ["Questions", questions],
          ["Sources", sources],
          ["Drafts", count("DRAFT")],
          ["Unread", unread],
        ].map(([label, value]) => (
          <article key={String(label)} className="card">
            <p className="text-sm text-muted">{label}</p>
            <p className="font-serif text-4xl">{value}</p>
          </article>
        ))}
      </div>
      <section className="mt-8">
        <h2 className="text-2xl">Recent hypotheses</h2>
        <div className="mt-3 grid gap-3">
          {recent.length === 0 ? (
            <p className="text-muted">No hypothesis is saved yet. The commute example in the seed queue becomes one after jobs run.</p>
          ) : (
            recent.map((item) => (
              <article key={item.id} className="card">
                <div className="mb-2 flex gap-2">
                  <StatusPill value={item.status} />
                  <span className="text-sm text-muted">{item.question.title}</span>
                </div>
                <Link className="link" href={`/notebook/hypotheses/${item.id}`}>
                  {item.text}
                </Link>
              </article>
            ))
          )}
        </div>
        <p className="mt-4 text-sm text-muted">
          Accepted {count("ACCEPTED")} · Rejected {count("REJECTED")}
        </p>
      </section>
    </div>
  );
}
