import { requireActor } from "@/lib/actor";
import { prisma } from "@/lib/prisma";
import { readQuery } from "@/lib/query";
import { ConfirmSubmit } from "@/components/confirm-submit";
import { Empty, PageIntro, QueryBanner } from "@/components/ui";
import { formatWhen } from "@/lib/format";
import { markAllNotificationsRead, markNotificationRead } from "@/server/notebook-actions";

export default async function NotificationsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const actor = await requireActor();
  const query = await readQuery(searchParams);
  const notes = await prisma.notification.findMany({
    where: { userId: actor.id },
    orderBy: { createdAt: "desc" },
    take: 50,
  });
  return (
    <div>
      <PageIntro
        eyebrow="Notices"
        title="What the bench told you"
        lede="Drafts, missing fields, and messages from the lab show up here."
        actions={
          notes.some((note) => !note.read) ? (
            <form action={markAllNotificationsRead}>
              <button className="btn btn-ghost" type="submit">
                Mark all read
              </button>
            </form>
          ) : null
        }
      />
      <QueryBanner error={query.error} notice={query.notice} />
      {notes.length === 0 ? (
        <Empty title="No notices" body="A finished or failed draft job will leave one here." />
      ) : (
        <div className="grid gap-3">
          {notes.map((note) => (
            <article key={note.id} className="card">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <h2 className="text-2xl">{note.title}</h2>
                <span className="text-sm text-muted">{note.read ? "Read" : "Unread"}</span>
              </div>
              <p className="mt-2">{note.body}</p>
              <p className="mt-2 text-sm text-muted">{formatWhen(note.createdAt)}</p>
              {note.read ? null : (
                <form className="mt-3" action={markNotificationRead}>
                  <input type="hidden" name="id" value={note.id} />
                  <ConfirmSubmit label="Mark read" confirm="Mark this notice read?" className="btn btn-ghost btn-small" />
                </form>
              )}
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
