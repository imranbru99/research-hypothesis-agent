import { prisma } from "@/lib/prisma";
import { hasPermission, requirePermission } from "@/lib/actor";
import { ActionForm } from "@/components/action-form";
import { Field, ForbiddenNote, PageIntro, SelectField, TextArea } from "@/components/ui";
import { saveUser } from "@/server/admin-actions";

export default async function NewUserPage() {
  const actor = await requirePermission("users.read");
  if (!hasPermission(actor, "users.write")) return <ForbiddenNote permission="users.write" />;
  const roles = await prisma.role.findMany({ orderBy: { name: "asc" } });
  const canAssign = hasPermission(actor, "roles.write");
  const userRole = roles.find((role) => role.name === "USER");
  return (
    <div>
      <PageIntro
        eyebrow="Accounts"
        title="New account"
        lede={canAssign ? "Choose any role." : "Without role editing, new accounts are researchers."}
      />
      <div className="card max-w-2xl">
        <ActionForm action={saveUser} submitLabel="Create account">
          <Field label="Name" name="name" required />
          <Field label="Email" name="email" type="email" required />
          <Field label="Affiliation" name="affiliation" />
          <TextArea label="Bio" name="bio" rows={3} />
          <Field label="Password" name="password" type="password" required />
          {canAssign ? (
            <SelectField
              label="Role"
              name="roleId"
              defaultValue={userRole?.id}
              options={roles.map((role) => ({ value: role.id, label: role.name }))}
            />
          ) : (
            <p className="text-sm text-muted">Role: USER</p>
          )}
        </ActionForm>
      </div>
    </div>
  );
}
