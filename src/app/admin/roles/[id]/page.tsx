import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { hasPermission, requirePermission } from "@/lib/actor";
import { readQuery } from "@/lib/query";
import { ActionForm } from "@/components/action-form";
import { ConfirmSubmit } from "@/components/confirm-submit";
import { Checkbox, Field, PageIntro, QueryBanner, TextArea } from "@/components/ui";
import { isSystemRole } from "@/lib/permissions";
import { deleteRole, saveRole } from "@/server/admin-actions";

export default async function RoleDetailPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const actor = await requirePermission("roles.read");
  const { id } = await params;
  const query = await readQuery(searchParams);
  const role = await prisma.role.findUnique({
    where: { id },
    include: { permissions: { include: { permission: true } }, _count: { select: { users: true } } },
  });
  if (!role) notFound();
  const permissions = await prisma.permission.findMany({ orderBy: { key: "asc" } });
  const granted = new Set(role.permissions.map((row) => row.permission.key));
  const canWrite = hasPermission(actor, "roles.write");
  return (
    <div>
      <PageIntro
        eyebrow="Roles"
        title={role.name}
        lede={`${role._count.users} account${role._count.users === 1 ? "" : "s"}. ${role.description}`}
      />
      <QueryBanner error={query.error} notice={query.notice} />
      {canWrite ? (
        <div className="card max-w-2xl">
          <ActionForm action={saveRole} submitLabel="Save role">
            <input type="hidden" name="id" value={role.id} />
            <Field label="Name" name="name" defaultValue={role.name} required hint={isSystemRole(role.name) ? "System role names stay fixed." : undefined} />
            <TextArea label="Description" name="description" defaultValue={role.description} rows={3} />
            <fieldset className="grid gap-2">
              <legend className="text-sm font-semibold">Permissions</legend>
              {permissions.map((permission) => (
                <Checkbox
                  key={permission.id}
                  name="permissions"
                  value={permission.key}
                  defaultChecked={granted.has(permission.key)}
                  label={`${permission.key} — ${permission.description}`}
                />
              ))}
            </fieldset>
          </ActionForm>
        </div>
      ) : (
        <div className="card max-w-2xl">
          <h2 className="text-2xl">Granted permissions</h2>
          <ul className="mt-3 grid gap-2 text-sm">
            {role.permissions.map((row) => (
              <li key={row.permissionId}>
                <span className="font-semibold">{row.permission.key}</span>
                <span className="text-muted"> — {row.permission.description}</span>
              </li>
            ))}
          </ul>
          <p className="mt-4 text-sm text-muted">Staff can review this list. Saving it requires roles.write, which admins hold.</p>
        </div>
      )}
      {canWrite && !isSystemRole(role.name) ? (
        <form className="mt-4" action={deleteRole}>
          <input type="hidden" name="id" value={role.id} />
          <ConfirmSubmit label="Delete role" confirm="Delete this role? It must have no accounts." className="btn btn-danger" />
        </form>
      ) : null}
    </div>
  );
}
