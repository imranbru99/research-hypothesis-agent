import type { Metadata } from "next";
import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { formatDay } from "@/lib/format";

export const metadata: Metadata = { title: "Journal" };

export default async function BlogIndexPage() {
  const posts = await prisma.blogPost.findMany({
    where: { published: true },
    orderBy: { publishedAt: "desc" },
    include: { author: { select: { name: true } } },
  });
  return (
    <div className="mx-auto max-w-3xl px-4 py-12">
      <p className="eyebrow">Journal</p>
      <h1 className="mt-2 text-5xl">Notes on keeping a hypothesis honest</h1>
      <div className="mt-8 grid gap-4">
        {posts.map((post) => (
          <article key={post.id} className="card">
            <h2 className="text-3xl">
              <Link className="link" href={`/blog/${post.slug}`}>
                {post.title}
              </Link>
            </h2>
            <p className="mt-2 text-sm text-muted">
              {post.publishedAt ? formatDay(post.publishedAt) : "Unscheduled"}
              {post.author ? ` · ${post.author.name}` : ""}
            </p>
            <p className="mt-3">{post.excerpt}</p>
          </article>
        ))}
        {posts.length === 0 ? <p className="text-muted">No journal notes are published yet.</p> : null}
      </div>
    </div>
  );
}
