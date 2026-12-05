import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { hasPermission, requirePermission } from "@/lib/actor";
import { readQuery } from "@/lib/query";
import { ActionForm } from "@/components/action-form";
import { ConfirmSubmit } from "@/components/confirm-submit";
import { Checkbox, Field, ForbiddenNote, PageIntro, QueryBanner, TextArea } from "@/components/ui";
import { deleteBlog, saveBlog } from "@/server/admin-actions";

export default async function BlogEditPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const actor = await requirePermission("admin.access");
  const { id } = await params;
  const query = await readQuery(searchParams);
  const post = await prisma.blogPost.findUnique({ where: { id } });
  if (!post) notFound();
  if (!hasPermission(actor, "blog.write")) return <ForbiddenNote permission="blog.write" />;
  return (
    <div>
      <PageIntro eyebrow="Journal" title={post.title} lede={`/blog/${post.slug}`} />
      <QueryBanner error={query.error} notice={query.notice} />
      <div className="card max-w-2xl">
        <ActionForm action={saveBlog} submitLabel="Save note">
          <input type="hidden" name="id" value={post.id} />
          <Field label="Title" name="title" defaultValue={post.title} required />
          <Field label="Slug" name="slug" defaultValue={post.slug} />
          <TextArea label="Excerpt" name="excerpt" defaultValue={post.excerpt} required rows={3} />
          <TextArea label="Content" name="content" defaultValue={post.content} required rows={12} />
          <Checkbox label="Published on the public journal" name="published" defaultChecked={post.published} />
        </ActionForm>
      </div>
      <form className="mt-4" action={deleteBlog}>
        <input type="hidden" name="id" value={post.id} />
        <ConfirmSubmit label="Delete note" confirm="Delete this journal note?" className="btn btn-danger" />
      </form>
    </div>
  );
}
