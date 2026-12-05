import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { hasPermission, requirePermission } from "@/lib/actor";
import { readQuery } from "@/lib/query";
import { formatDay } from "@/lib/format";
import { PageIntro, QueryBanner, StatusPill } from "@/components/ui";

export default async function AdminBlogPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const actor = await requirePermission("admin.access");
  const query = await readQuery(searchParams);
  const posts = await prisma.blogPost.findMany({ orderBy: { updatedAt: "desc" }, include: { author: { select: { name: true } } } });
  return (
    <div>
      <PageIntro
        eyebrow="Journal"
        title="Public notes"
        actions={
          hasPermission(actor, "blog.write") ? (
            <Link className="btn btn-primary" href="/admin/blog/new">
              New note
            </Link>
          ) : null
        }
      />
      <QueryBanner error={query.error} notice={query.notice} />
      <div className="grid gap-3">
        {posts.map((post) => (
          <article key={post.id} className="card">
            <div className="flex flex-wrap items-center gap-2">
              <StatusPill value={post.published ? "OPEN" : "ARCHIVED"} />
              <span className="text-sm text-muted">{post.published ? "Published" : "Hidden"}</span>
            </div>
            <h2 className="mt-2 text-2xl">
              <Link className="link" href={`/admin/blog/${post.id}`}>
                {post.title}
              </Link>
            </h2>
            <p className="text-sm text-muted">
              /blog/{post.slug}
              {post.publishedAt ? ` · ${formatDay(post.publishedAt)}` : ""}
              {post.author ? ` · ${post.author.name}` : ""}
            </p>
          </article>
        ))}
      </div>
    </div>
  );
}
