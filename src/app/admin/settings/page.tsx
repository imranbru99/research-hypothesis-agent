import { hasPermission, requirePermission } from "@/lib/actor";
import { readQuery } from "@/lib/query";
import { settingsMap } from "@/lib/settings";
import { ActionForm } from "@/components/action-form";
import { Checkbox, Field, ForbiddenNote, PageIntro, QueryBanner } from "@/components/ui";
import { saveSettings } from "@/server/admin-actions";

export default async function SettingsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const actor = await requirePermission("admin.access");
  const query = await readQuery(searchParams);
  const settings = await settingsMap();
  if (!hasPermission(actor, "settings.write")) return <ForbiddenNote permission="settings.write" />;
  return (
    <div>
      <PageIntro
        eyebrow="Settings"
        title="Lab settings"
        lede="generatorEnabled controls whether HYPOTHESIS_DRAFT may write a sentence. Turning it off does not delete existing drafts."
      />
      <QueryBanner error={query.error} notice={query.notice} />
      <div className="card max-w-2xl">
        <ActionForm action={saveSettings} submitLabel="Save settings">
          <Field label="Site name" name="siteName" defaultValue={settings.siteName} required />
          <Field label="Lab name" name="labName" defaultValue={settings.labName} required />
          <Field label="Support email" name="supportEmail" type="email" defaultValue={settings.supportEmail} required />
          <Checkbox label="Generator enabled" name="generatorEnabled" defaultChecked={settings.generatorEnabled} />
        </ActionForm>
      </div>
    </div>
  );
}
