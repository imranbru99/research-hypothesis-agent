import { prisma } from "@/lib/prisma";
import { hasPermission, requirePermission } from "@/lib/actor";
import { readQuery } from "@/lib/query";
import { ActionForm } from "@/components/action-form";
import { ConfirmSubmit } from "@/components/confirm-submit";
import { Checkbox, Field, ForbiddenNote, PageIntro, QueryBanner, TextArea } from "@/components/ui";
import { deleteTestimonial, saveTestimonial } from "@/server/admin-actions";

export default async function TestimonialsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const actor = await requirePermission("admin.access");
  const query = await readQuery(searchParams);
  const rows = await prisma.testimonial.findMany({ orderBy: { createdAt: "asc" } });
  const canWrite = hasPermission(actor, "testimonials.write");
  return (
    <div>
      <PageIntro eyebrow="Testimonials" title="Public quotes" lede="Published quotes appear on the home page. Use a role, not a borrowed name." />
      <QueryBanner error={query.error} notice={query.notice} />
      {canWrite ? (
        <div className="card mb-6 max-w-2xl">
          <h2 className="text-2xl">Add a quote</h2>
          <div className="mt-3">
            <ActionForm action={saveTestimonial} submitLabel="Add quote">
              <Field label="Name or role label" name="name" required />
              <Field label="Role" name="role" required />
              <TextArea label="Quote" name="quote" required rows={4} />
              <Checkbox label="Published" name="published" defaultChecked />
            </ActionForm>
          </div>
        </div>
      ) : (
        <ForbiddenNote permission="testimonials.write" />
      )}
      <div className="grid gap-4">
        {rows.map((row) => (
          <article key={row.id} className="card">
            {canWrite ? (
              <ActionForm action={saveTestimonial} submitLabel="Save quote" secondary>
                <input type="hidden" name="id" value={row.id} />
                <Field idPrefix={row.id} label="Name or role label" name="name" defaultValue={row.name} required />
                <Field idPrefix={row.id} label="Role" name="role" defaultValue={row.role} required />
                <TextArea idPrefix={row.id} label="Quote" name="quote" defaultValue={row.quote} required rows={4} />
                <Checkbox label="Published" name="published" defaultChecked={row.published} />
              </ActionForm>
            ) : (
              <p>{row.quote}</p>
            )}
            {canWrite ? (
              <form className="mt-3" action={deleteTestimonial}>
                <input type="hidden" name="id" value={row.id} />
                <ConfirmSubmit label="Delete quote" confirm="Delete this quote?" />
              </form>
            ) : null}
          </article>
        ))}
      </div>
    </div>
  );
}
