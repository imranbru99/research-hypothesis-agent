import Link from "next/link";
import { headers } from "next/headers";
import { ThemeToggle } from "./theme-toggle";
import { logout } from "@/server/auth-actions";

const links = [
  { href: "/notebook", label: "Overview" },
  { href: "/notebook/questions", label: "Questions" },
  { href: "/notebook/hypotheses", label: "Hypotheses" },
  { href: "/notebook/sources", label: "Sources" },
  { href: "/notebook/notifications", label: "Notifications" },
  { href: "/notebook/profile", label: "Profile" },
];

export async function NotebookShell({
  name,
  roleName,
  unread,
  children,
}: {
  name: string;
  roleName: string;
  unread: number;
  children: React.ReactNode;
}) {
  const pathname = (await headers()).get("x-pathname") ?? "";
  return (
    <div className="mx-auto flex w-full max-w-6xl flex-1 flex-col px-4 py-6">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <div>
          <Link href="/notebook" className="font-serif text-2xl no-underline">
            Notebook
          </Link>
          <p className="text-sm text-muted">
            {name} · {roleName}
            {unread ? ` · ${unread} unread` : ""}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <ThemeToggle />
          <Link className="btn btn-ghost btn-small" href="/">
            Site
          </Link>
          <form action={logout}>
            <button className="btn btn-ghost btn-small" type="submit">
              Sign out
            </button>
          </form>
        </div>
      </div>
      <nav className="mb-6 flex flex-wrap gap-4" aria-label="Notebook">
        {links.map((link) => {
          const active = link.href === "/notebook" ? pathname === "/notebook" : pathname.startsWith(link.href);
          return (
            <Link key={link.href} href={link.href} className="nav-link" aria-current={active ? "page" : undefined}>
              {link.label}
              {link.href.endsWith("notifications") && unread ? ` (${unread})` : ""}
            </Link>
          );
        })}
      </nav>
      <div className="flex-1">{children}</div>
    </div>
  );
}
