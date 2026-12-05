import { redirect } from "next/navigation";
import { hasPermission, requireActor } from "@/lib/actor";
import { AdminShell } from "@/components/admin-shell";

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const actor = await requireActor();
  if (!hasPermission(actor, "admin.access")) redirect("/forbidden");
  return (
    <AdminShell name={actor.name} roleName={actor.roleName}>
      <main id="main">{children}</main>
    </AdminShell>
  );
}
