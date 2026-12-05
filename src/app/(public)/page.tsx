import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { siteName } from "@/lib/site";

export default async function HomePage() {
  const [posts, quotes, plans] = await Promise.all([
    prisma.blogPost.findMany({ where: { published: true }, orderBy: { publishedAt: "desc" }, take: 3 }),
    prisma.testimonial.findMany({ where: { published: true }, orderBy: { createdAt: "asc" }, take: 3 }),
    prisma.pricingPlan.findMany({ orderBy: { sortOrder: "asc" }, take: 3 }),
  ]);

  return (
    <div>
      <section className="mx-auto grid max-w-6xl gap-8 px-4 py-16 md:grid-cols-[1.2fr_0.8fr] md:items-center">
        <div>
          <p className="eyebrow">Lab notebook</p>
          <h1 className="mt-2 text-5xl leading-tight">Write the hypothesis you can actually point at.</h1>
          <p className="mt-4 max-w-xl text-lg text-muted">
            {siteName} stores a research question, the variables, and the sources you already have. A job then drafts
            one sentence from those fields: if the independent changes, the dependent will move, because of the mechanism you named.
          </p>
          <div className="mt-6 flex flex-wrap gap-2">
            <Link className="btn btn-primary" href="/register">
              Open a notebook
            </Link>
            <Link className="btn btn-ghost" href="/features">
              See the sentence shape
            </Link>
          </div>
        </div>
        <div className="card">
          <p className="eyebrow">Assembled example</p>
          <p className="sentence mt-3">
            If morning commute time increases, sustained focus will decrease, because longer commutes consume attentional resources before focused work begins.
          </p>
          <p className="mt-4 text-sm text-muted">
            Every word in the brackets comes from a stored field. The bench does not search the web and does not invent a citation.
          </p>
        </div>
      </section>

      <section className="mx-auto grid max-w-6xl gap-4 px-4 pb-12 md:grid-cols-3">
        {[
          ["1. Store the question", "Title, the question itself, a discipline, and the mechanism you think is doing the work."],
          ["2. Name both variables", "Independent and dependent, each with a direction. The draft waits until both exist."],
          ["3. Accept, edit, or reject", "The job writes a draft. You keep it, change the wording, or set it aside and link your sources."],
        ].map(([title, body]) => (
          <article key={title} className="card">
            <h2 className="text-2xl">{title}</h2>
            <p className="mt-2 text-muted">{body}</p>
          </article>
        ))}
      </section>

      <section className="mx-auto max-w-6xl px-4 pb-12">
        <div className="card">
          <h2 className="text-3xl">A notebook aid, not a paper mill</h2>
          <p className="mt-3 max-w-3xl text-muted">
            Ordinary questions belong here: commute time and focus, soil moisture and yield, sleep and recall. The draft is a
            lab sentence for your own records. It is not a finding, not advice for a harmful experiment, and not a wet-lab protocol.
          </p>
        </div>
      </section>

      {quotes.length ? (
        <section className="mx-auto grid max-w-6xl gap-4 px-4 pb-12 md:grid-cols-3">
          {quotes.map((quote) => (
            <blockquote key={quote.id} className="card">
              <p>“{quote.quote}”</p>
              <footer className="mt-3 text-sm text-muted">
                {quote.name}, {quote.role}
              </footer>
            </blockquote>
          ))}
        </section>
      ) : null}

      {plans.length ? (
        <section className="mx-auto max-w-6xl px-4 pb-12">
          <div className="mb-4 flex items-end justify-between gap-3">
            <h2 className="text-3xl">Plans</h2>
            <Link className="link" href="/pricing">
              Compare plans
            </Link>
          </div>
          <div className="grid gap-4 md:grid-cols-3">
            {plans.map((plan) => (
              <article key={plan.id} className="card">
                <h3 className="text-2xl">{plan.name}</h3>
                <p className="mt-1 text-brass">{plan.priceLabel}</p>
                <p className="mt-2 text-sm text-muted">{plan.description}</p>
              </article>
            ))}
          </div>
        </section>
      ) : null}

      {posts.length ? (
        <section className="mx-auto max-w-6xl px-4 pb-16">
          <h2 className="text-3xl">From the journal</h2>
          <div className="mt-4 grid gap-4 md:grid-cols-3">
            {posts.map((post) => (
              <article key={post.id} className="card">
                <h3 className="text-2xl">
                  <Link className="link" href={`/blog/${post.slug}`}>
                    {post.title}
                  </Link>
                </h3>
                <p className="mt-2 text-sm text-muted">{post.excerpt}</p>
              </article>
            ))}
          </div>
        </section>
      ) : null}
    </div>
  );
}
