import { prisma } from "@/lib/prisma";
import { requirePermission } from "@/lib/actor";
import { readQuery } from "@/lib/query";
import { formatWhen } from "@/lib/format";
import { ConfirmSubmit } from "@/components/confirm-submit";
import { PageIntro, QueryBanner, StatusPill } from "@/components/ui";
import { deleteContact, updateContact } from "@/server/admin-actions";

export default async function MessagesPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  await requirePermission("contacts.read");
  const query = await readQuery(searchParams);
  const messages = await prisma.contactMessage.findMany({ orderBy: { createdAt: "desc" } });
  return (
    <div>
      <PageIntro eyebrow="Messages" title="Contact inbox" lede="Public contact submissions land here. Status is new, read, or archived." />
      <QueryBanner error={query.error} notice={query.notice} />
      <div className="grid gap-4">
        {messages.map((message) => (
          <article key={message.id} className="card">
            <div className="flex flex-wrap items-center gap-2">
              <StatusPill value={message.status} />
              <h2 className="text-2xl">{message.subject}</h2>
            </div>
            <p className="mt-2 text-sm text-muted">
              {message.name} · {message.email} · {formatWhen(message.createdAt)}
            </p>
            <p className="mt-3">{message.message}</p>
            <div className="mt-3 flex flex-wrap gap-2">
              {["NEW", "READ", "ARCHIVED"].map((status) => (
                <form key={status} action={updateContact}>
                  <input type="hidden" name="id" value={message.id} />
                  <input type="hidden" name="status" value={status} />
                  <button className="btn btn-ghost btn-small" type="submit">
                    Mark {status.toLowerCase()}
                  </button>
                </form>
              ))}
              <form action={deleteContact}>
                <input type="hidden" name="id" value={message.id} />
                <ConfirmSubmit label="Delete" confirm="Delete this message?" />
              </form>
            </div>
          </article>
        ))}
        {messages.length === 0 ? <p className="text-muted">No messages yet.</p> : null}
      </div>
    </div>
  );
}
