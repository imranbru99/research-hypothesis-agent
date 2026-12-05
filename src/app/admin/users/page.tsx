import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { hasPermission, requirePermission } from "@/lib/actor";
import { readQuery } from "@/lib/query";
import { PAGE_SIZE, PageIntro, Pager, QueryBanner, SearchForm } from "@/components/ui";

export default async function UsersPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const actor = await requirePermission("users.read");
  const query = await readQuery(searchParams);
  const where = query.q
    ? { OR: [{ name: { contains: query.q } }, { email: { contains: query.q } }, { affiliation: { contains: query.q } }] }
    : {};
  const [total, rows] = await Promise.all([
    prisma.user.count({ where }),
    prisma.user.findMany({
      where,
      orderBy: { name: "asc" },
      skip: (query.page - 1) * PAGE_SIZE,
      take: PAGE_SIZE,
      include: { role: { select: { name: true } } },
    }),
  ]);
  return (
    <div>
      <PageIntro
        eyebrow="Accounts"
        title="Users"
        lede={
          hasPermission(actor, "users.delete")
            ? "Admins can delete accounts. Staff can edit details but cannot delete."
            : "Your role can edit accounts. Deletion stays with an admin."
        }
        actions={
          hasPermission(actor, "users.write") ? (
            <Link className="btn btn-primary" href="/admin/users/new">
              New account
            </Link>
          ) : null
        }
      />
      <QueryBanner error={query.error} notice={query.notice} />
      <SearchForm pathname="/admin/users" q={query.q} placeholder="Name, email, or affiliation" />
      <div className="table-wrap card">
        <table className="data">
          <thead>
            <tr>
              <th>Name</th>
              <th>Email</th>
              <th>Role</th>
              <th>Affiliation</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr key={row.id}>
                <td>
                  <Link className="link" href={`/admin/users/${row.id}`}>
                    {row.name}
                  </Link>
                </td>
                <td>{row.email}</td>
                <td>{row.role.name}</td>
                <td>{row.affiliation || "—"}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <Pager page={query.page} total={total} pathname="/admin/users" params={{ q: query.q }} />
    </div>
  );
}
