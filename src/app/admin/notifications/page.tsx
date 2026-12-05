import { prisma } from "@/lib/prisma";
import { hasPermission, requirePermission } from "@/lib/actor";
import { readQuery } from "@/lib/query";
import { formatWhen } from "@/lib/format";
import { ActionForm } from "@/components/action-form";
import { ConfirmSubmit } from "@/components/confirm-submit";
import { Field, ForbiddenNote, PageIntro, QueryBanner, SelectField, TextArea } from "@/components/ui";
import { deleteNotification, sendNotification } from "@/server/admin-actions";

export default async function AdminNotificationsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const actor = await requirePermission("admin.access");
  const query = await readQuery(searchParams);
  const [notes, users] = await Promise.all([
    prisma.notification.findMany({
      orderBy: { createdAt: "desc" },
      take: 40,
      include: { user: { select: { email: true } } },
    }),
    prisma.user.findMany({ orderBy: { name: "asc" }, select: { id: true, name: true, email: true } }),
  ]);
  const canWrite = hasPermission(actor, "notifications.write");
  return (
    <div>
      <PageIntro eyebrow="Notices" title="Notebook notices" lede="Draft jobs also write notices. This form sends one by hand." />
      <QueryBanner error={query.error} notice={query.notice} />
      {canWrite ? (
        <div className="card mb-6 max-w-2xl">
          <ActionForm action={sendNotification} submitLabel="Send notice">
            <SelectField
              label="Recipient"
              name="userId"
              options={users.map((user) => ({ value: user.id, label: `${user.name} (${user.email})` }))}
            />
            <Field label="Title" name="title" required />
            <TextArea label="Body" name="body" required rows={4} />
          </ActionForm>
        </div>
      ) : (
        <ForbiddenNote permission="notifications.write" />
      )}
      <div className="grid gap-3">
        {notes.map((note) => (
          <article key={note.id} className="card">
            <div className="flex flex-wrap justify-between gap-2">
              <h2 className="text-2xl">{note.title}</h2>
              <span className="text-sm text-muted">
                {note.user.email} · {note.read ? "Read" : "Unread"} · {formatWhen(note.createdAt)}
              </span>
            </div>
            <p className="mt-2">{note.body}</p>
            {canWrite ? (
              <form className="mt-3" action={deleteNotification}>
                <input type="hidden" name="id" value={note.id} />
                <ConfirmSubmit label="Delete" confirm="Delete this notice?" />
              </form>
            ) : null}
          </article>
        ))}
      </div>
    </div>
  );
}
