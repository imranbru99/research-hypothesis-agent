import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { Prose } from "@/components/prose";
import { formatDay } from "@/lib/format";

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const post = await prisma.blogPost.findUnique({ where: { slug } });
  if (!post || !post.published) return { title: "Journal" };
  return { title: post.title, description: post.excerpt };
}

export default async function BlogPostPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const post = await prisma.blogPost.findUnique({
    where: { slug },
    include: { author: { select: { name: true } } },
  });
  if (!post || !post.published) notFound();
  return (
    <article className="mx-auto max-w-3xl px-4 py-12">
      <p className="eyebrow">
        <Link className="link" href="/blog">
          Journal
        </Link>
      </p>
      <h1 className="mt-2 text-5xl">{post.title}</h1>
      <p className="mt-3 text-sm text-muted">
        {post.publishedAt ? formatDay(post.publishedAt) : ""}
        {post.author ? ` · ${post.author.name}` : ""}
      </p>
      <p className="mt-4 text-lg text-muted">{post.excerpt}</p>
      <div className="mt-8">
        <Prose content={post.content} />
      </div>
    </article>
  );
}
