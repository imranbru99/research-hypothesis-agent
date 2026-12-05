import type { Metadata } from "next";
import Link from "next/link";
import { prisma } from "@/lib/prisma";

export const metadata: Metadata = { title: "Pricing" };

export default async function PricingPage() {
  const plans = await prisma.pricingPlan.findMany({ orderBy: { sortOrder: "asc" } });
  return (
    <div className="mx-auto max-w-6xl px-4 py-12">
      <p className="eyebrow">Pricing</p>
      <h1 className="mt-2 text-5xl">Pay for the bench, not for a hidden model.</h1>
      <p className="mt-3 max-w-2xl text-muted">
        These plans describe how a lab might share the notebook. This demo does not charge a card. Drafts stay deterministic
        on every plan.
      </p>
      <div className="mt-8 grid gap-4 md:grid-cols-3">
        {plans.map((plan) => (
          <article key={plan.id} className={`card ${plan.highlighted ? "ring-2 ring-accent" : ""}`}>
            <h2 className="text-3xl">{plan.name}</h2>
            <p className="mt-1 text-brass">{plan.priceLabel}</p>
            <p className="mt-3 text-muted">{plan.description}</p>
            <ul className="mt-4 grid gap-1 text-sm">
              {plan.features.split("\n").filter(Boolean).map((feature) => (
                <li key={feature}>{feature}</li>
              ))}
            </ul>
          </article>
        ))}
      </div>
      <p className="mt-8 text-sm text-muted">
        Need a department setup? <Link className="link" href="/contact">Write the methods office note</Link>.
      </p>
    </div>
  );
}
