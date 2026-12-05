import { prisma } from "@/lib/prisma";
import { hasPermission, requirePermission } from "@/lib/actor";
import { readQuery } from "@/lib/query";
import { formatWhen } from "@/lib/format";
import { ActionForm } from "@/components/action-form";
import { ConfirmSubmit } from "@/components/confirm-submit";
import { Field, ForbiddenNote, PageIntro, QueryBanner } from "@/components/ui";
import { deleteMedia, saveMedia } from "@/server/admin-actions";

export default async function MediaPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const actor = await requirePermission("admin.access");
  const query = await readQuery(searchParams);
  const assets = await prisma.mediaAsset.findMany({ orderBy: { createdAt: "desc" }, include: { user: { select: { email: true } } } });
  const canWrite = hasPermission(actor, "media.write");
  return (
    <div>
      <PageIntro eyebrow="Media" title="Media records" lede="These rows point at files already on the site, such as /media/mark.svg. The form does not upload a binary." />
      <QueryBanner error={query.error} notice={query.notice} />
      {canWrite ? (
        <div className="card mb-6 max-w-2xl">
          <h2 className="text-2xl">Add a record</h2>
          <div className="mt-3">
            <ActionForm action={saveMedia} submitLabel="Add media">
              <Field label="Filename" name="filename" required />
              <Field label="Mime type" name="mimeType" required hint="Example: image/svg+xml" />
              <Field label="URL" name="url" required hint="A path starting with / or an https URL." />
              <Field label="Alt text" name="alt" />
            </ActionForm>
          </div>
        </div>
      ) : (
        <ForbiddenNote permission="media.write" />
      )}
      <div className="grid gap-4">
        {assets.map((asset) => (
          <article key={asset.id} className="card">
            <p className="text-sm text-muted">
              {asset.user?.email ?? "Unassigned"} · {formatWhen(asset.createdAt)}
            </p>
            {canWrite ? (
              <div className="mt-3">
                <ActionForm action={saveMedia} submitLabel="Save record" secondary>
                  <input type="hidden" name="id" value={asset.id} />
                  <Field idPrefix={asset.id} label="Filename" name="filename" defaultValue={asset.filename} required />
                  <Field idPrefix={asset.id} label="Mime type" name="mimeType" defaultValue={asset.mimeType} required />
                  <Field idPrefix={asset.id} label="URL" name="url" defaultValue={asset.url} required />
                  <Field idPrefix={asset.id} label="Alt text" name="alt" defaultValue={asset.alt} />
                </ActionForm>
              </div>
            ) : (
              <p className="mt-2">
                {asset.filename} · {asset.url}
              </p>
            )}
            {asset.url.startsWith("/") ? (
              <p className="mt-2 text-sm">
                <a className="link" href={asset.url}>
                  Open file
                </a>
              </p>
            ) : null}
            {canWrite ? (
              <form className="mt-3" action={deleteMedia}>
                <input type="hidden" name="id" value={asset.id} />
                <ConfirmSubmit label="Delete record" confirm="Delete this media record? The file on disk is left in place." />
              </form>
            ) : null}
          </article>
        ))}
      </div>
    </div>
  );
}
