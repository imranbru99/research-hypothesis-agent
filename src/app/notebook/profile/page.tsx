import { requireActor } from "@/lib/actor";
import { readQuery } from "@/lib/query";
import { ActionForm } from "@/components/action-form";
import { Field, PageIntro, QueryBanner, TextArea } from "@/components/ui";
import { updateProfile } from "@/server/notebook-actions";

export default async function ProfilePage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const actor = await requireActor();
  const query = await readQuery(searchParams);
  return (
    <div>
      <PageIntro
        eyebrow="Profile"
        title="Your notebook identity"
        lede={`${actor.email} · ${actor.roleName}. The session cookie updates when you save a new name.`}
      />
      <QueryBanner error={query.error} notice={query.notice} />
      <div className="card max-w-2xl">
        <ActionForm action={updateProfile} submitLabel="Save profile">
          <Field label="Name" name="name" defaultValue={actor.name} required />
          <Field label="Affiliation" name="affiliation" defaultValue={actor.affiliation} />
          <TextArea label="Bio" name="bio" defaultValue={actor.bio} rows={4} />
          <Field label="Current password" name="currentPassword" type="password" autoComplete="current-password" hint="Required only if you set a new password." />
          <Field label="New password" name="password" type="password" autoComplete="new-password" />
        </ActionForm>
      </div>
    </div>
  );
}
