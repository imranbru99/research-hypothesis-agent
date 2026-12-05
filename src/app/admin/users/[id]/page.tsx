import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { hasPermission, requirePermission } from "@/lib/actor";
import { readQuery } from "@/lib/query";
import { ActionForm } from "@/components/action-form";
import { ConfirmSubmit } from "@/components/confirm-submit";
import { Field, PageIntro, QueryBanner, SelectField, TextArea } from "@/components/ui";
import { deleteUser, saveUser } from "@/server/admin-actions";

export default async function UserDetailPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const actor = await requirePermission("users.read");
  const { id } = await params;
  const query = await readQuery(searchParams);
  const user = await prisma.user.findUnique({ where: { id }, include: { role: true } });
  if (!user) notFound();
  const roles = await prisma.role.findMany({ orderBy: { name: "asc" } });
  const canWrite = hasPermission(actor, "users.write");
  const canAssign = hasPermission(actor, "roles.write");
  const canDelete = hasPermission(actor, "users.delete");
  return (
    <div>
      <PageIntro eyebrow="Accounts" title={user.name} lede={`${user.email} · ${user.role.name}`} />
      <QueryBanner error={query.error} notice={query.notice} />
      {canWrite ? (
        <div className="card max-w-2xl">
          <ActionForm action={saveUser} submitLabel="Save account">
            <input type="hidden" name="id" value={user.id} />
            <Field label="Name" name="name" defaultValue={user.name} required />
            <Field label="Email" name="email" type="email" defaultValue={user.email} required />
            <Field label="Affiliation" name="affiliation" defaultValue={user.affiliation} />
            <TextArea label="Bio" name="bio" defaultValue={user.bio} rows={3} />
            <Field label="New password" name="password" type="password" hint="Leave blank to keep the current password." />
            {canAssign ? (
              <SelectField
                label="Role"
                name="roleId"
                defaultValue={user.roleId}
                options={roles.map((role) => ({ value: role.id, label: role.name }))}
              />
            ) : (
              <p className="text-sm text-muted">Role stays {user.role.name}. Changing roles needs roles.write.</p>
            )}
          </ActionForm>
        </div>
      ) : (
        <p className="text-muted">You can read this account but not edit it.</p>
      )}
      {canDelete && user.id !== actor.id ? (
        <form className="mt-4" action={deleteUser}>
          <input type="hidden" name="id" value={user.id} />
          <ConfirmSubmit
            label="Delete account"
            confirm="Delete this account and its notebook? This cannot be undone."
            className="btn btn-danger"
          />
        </form>
      ) : (
        <p className="mt-4 text-sm text-muted">
          {canDelete ? "You cannot delete the account you are signed in with." : "Account deletion is limited to admins."}
        </p>
      )}
    </div>
  );
}
