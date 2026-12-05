import { prisma } from "@/lib/prisma";
import { hasPermission, requirePermission } from "@/lib/actor";
import { readQuery } from "@/lib/query";
import { ActionForm } from "@/components/action-form";
import { ConfirmSubmit } from "@/components/confirm-submit";
import { Checkbox, Field, ForbiddenNote, PageIntro, QueryBanner, TextArea } from "@/components/ui";
import { deletePricing, savePricing } from "@/server/admin-actions";

export default async function PricingAdminPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const actor = await requirePermission("admin.access");
  const query = await readQuery(searchParams);
  const plans = await prisma.pricingPlan.findMany({ orderBy: { sortOrder: "asc" } });
  const canWrite = hasPermission(actor, "pricing.write");
  return (
    <div>
      <PageIntro eyebrow="Pricing" title="Plans on the public page" lede="One feature per line. This demo does not charge a card." />
      <QueryBanner error={query.error} notice={query.notice} />
      {canWrite ? (
        <div className="card mb-6 max-w-2xl">
          <h2 className="text-2xl">Add a plan</h2>
          <div className="mt-3">
            <ActionForm action={savePricing} submitLabel="Add plan">
              <Field label="Name" name="name" required />
              <Field label="Price label" name="priceLabel" required />
              <TextArea label="Description" name="description" required rows={3} />
              <TextArea label="Features" name="features" rows={4} hint="One feature per line." />
              <Field label="Sort order" name="sortOrder" defaultValue="4" />
              <Checkbox label="Highlight on the pricing page" name="highlighted" />
            </ActionForm>
          </div>
        </div>
      ) : (
        <ForbiddenNote permission="pricing.write" />
      )}
      <div className="grid gap-4">
        {plans.map((plan) => (
          <article key={plan.id} className="card">
            {canWrite ? (
              <ActionForm action={savePricing} submitLabel="Save plan" secondary>
                <input type="hidden" name="id" value={plan.id} />
                <Field idPrefix={plan.id} label="Name" name="name" defaultValue={plan.name} required />
                <Field idPrefix={plan.id} label="Price label" name="priceLabel" defaultValue={plan.priceLabel} required />
                <TextArea idPrefix={plan.id} label="Description" name="description" defaultValue={plan.description} required rows={3} />
                <TextArea idPrefix={plan.id} label="Features" name="features" defaultValue={plan.features} rows={4} />
                <Field idPrefix={plan.id} label="Sort order" name="sortOrder" defaultValue={String(plan.sortOrder)} />
                <Checkbox label="Highlight" name="highlighted" defaultChecked={plan.highlighted} />
              </ActionForm>
            ) : (
              <h2 className="text-2xl">{plan.name}</h2>
            )}
            {canWrite ? (
              <form className="mt-3" action={deletePricing}>
                <input type="hidden" name="id" value={plan.id} />
                <ConfirmSubmit label="Delete plan" confirm="Delete this plan?" />
              </form>
            ) : null}
          </article>
        ))}
      </div>
    </div>
  );
}
