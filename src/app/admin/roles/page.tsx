import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { hasPermission, requirePermission } from "@/lib/actor";
import { readQuery } from "@/lib/query";
import { PageIntro, QueryBanner } from "@/components/ui";

export default async function RolesPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const actor = await requirePermission("roles.read");
  const query = await readQuery(searchParams);
  const roles = await prisma.role.findMany({
    orderBy: { name: "asc" },
    include: { _count: { select: { users: true, permissions: true } } },
  });
  return (
    <div>
      <PageIntro
        eyebrow="Roles"
        title="Roles and permissions"
        lede={
          hasPermission(actor, "roles.write")
            ? "System roles ADMIN, STAFF, and USER can be re-granted, not renamed."
            : "You can read roles. Editing them is reserved for admins."
        }
        actions={
          hasPermission(actor, "roles.write") ? (
            <Link className="btn btn-primary" href="/admin/roles/new">
              New role
            </Link>
          ) : null
        }
      />
      <QueryBanner error={query.error} notice={query.notice} />
      <div className="table-wrap card">
        <table className="data">
          <thead>
            <tr>
              <th>Role</th>
              <th>Accounts</th>
              <th>Permissions</th>
            </tr>
          </thead>
          <tbody>
            {roles.map((role) => (
              <tr key={role.id}>
                <td>
                  <Link className="link" href={`/admin/roles/${role.id}`}>
                    {role.name}
                  </Link>
                  <p className="text-sm text-muted">{role.description}</p>
                </td>
                <td>{role._count.users}</td>
                <td>{role._count.permissions}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
