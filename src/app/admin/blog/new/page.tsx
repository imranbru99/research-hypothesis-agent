import { hasPermission, requirePermission } from "@/lib/actor";
import { ActionForm } from "@/components/action-form";
import { Checkbox, Field, ForbiddenNote, PageIntro, TextArea } from "@/components/ui";
import { saveBlog } from "@/server/admin-actions";

export default async function NewBlogPage() {
  const actor = await requirePermission("admin.access");
  if (!hasPermission(actor, "blog.write")) return <ForbiddenNote permission="blog.write" />;
  return (
    <div>
      <PageIntro eyebrow="Journal" title="New note" lede="Separate paragraphs with a blank line. Start a line with ## for a heading or - for a list." />
      <div className="card max-w-2xl">
        <ActionForm action={saveBlog} submitLabel="Publish draft">
          <Field label="Title" name="title" required />
          <Field label="Slug" name="slug" hint="Optional. Built from the title if you leave it blank." />
          <TextArea label="Excerpt" name="excerpt" required rows={3} />
          <TextArea label="Content" name="content" required rows={12} />
          <Checkbox label="Published on the public journal" name="published" />
        </ActionForm>
      </div>
    </div>
  );
}
