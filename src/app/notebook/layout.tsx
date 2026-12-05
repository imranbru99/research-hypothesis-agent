import { redirect } from "next/navigation";
import { hasPermission, requireActor } from "@/lib/actor";
import { NotebookShell } from "@/components/notebook-shell";
import { prisma } from "@/lib/prisma";

export default async function NotebookLayout({ children }: { children: React.ReactNode }) {
  const actor = await requireActor();
  if (!hasPermission(actor, "app.access")) redirect("/forbidden");
  const unread = await prisma.notification.count({ where: { userId: actor.id, read: false } });
  return (
    <NotebookShell name={actor.name} roleName={actor.roleName} unread={unread}>
      <main id="main">{children}</main>
    </NotebookShell>
  );
}
