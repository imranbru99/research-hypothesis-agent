import { prisma } from "@/lib/prisma";
import { hasPermission, requirePermission } from "@/lib/actor";
import { ActionForm } from "@/components/action-form";
import { Checkbox, Field, ForbiddenNote, PageIntro, TextArea } from "@/components/ui";
import { saveRole } from "@/server/admin-actions";

export default async function NewRolePage() {
  const actor = await requirePermission("roles.read");
  if (!hasPermission(actor, "roles.write")) return <ForbiddenNote permission="roles.write" />;
  const permissions = await prisma.permission.findMany({ orderBy: { key: "asc" } });
  return (
    <div>
      <PageIntro eyebrow="Roles" title="New role" lede="Grant only what this role should be able to do. Names are stored in uppercase." />
      <div className="card max-w-2xl">
        <ActionForm action={saveRole} submitLabel="Create role">
          <Field label="Name" name="name" required hint="Letters and numbers. Example: LIBRARIAN." />
          <TextArea label="Description" name="description" rows={3} />
          <fieldset className="grid gap-2">
            <legend className="text-sm font-semibold">Permissions</legend>
            {permissions.map((permission) => (
              <Checkbox key={permission.id} name="permissions" value={permission.key} label={`${permission.key} — ${permission.description}`} />
            ))}
          </fieldset>
        </ActionForm>
      </div>
    </div>
  );
}
