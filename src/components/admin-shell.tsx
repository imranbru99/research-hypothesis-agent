import Link from "next/link";
import { headers } from "next/headers";
import { ThemeToggle } from "./theme-toggle";
import { logout } from "@/server/auth-actions";

const links = [
  { href: "/admin", label: "Overview" },
  { href: "/admin/questions", label: "Questions" },
  { href: "/admin/variables", label: "Variables" },
  { href: "/admin/sources", label: "Sources" },
  { href: "/admin/hypotheses", label: "Hypotheses" },
  { href: "/admin/users", label: "Users" },
  { href: "/admin/roles", label: "Roles" },
  { href: "/admin/audit", label: "Audit" },
  { href: "/admin/jobs", label: "Jobs" },
  { href: "/admin/settings", label: "Settings" },
  { href: "/admin/blog", label: "Journal" },
  { href: "/admin/notifications", label: "Notices" },
  { href: "/admin/export", label: "Export" },
  { href: "/admin/media", label: "Media" },
  { href: "/admin/messages", label: "Messages" },
  { href: "/admin/testimonials", label: "Testimonials" },
  { href: "/admin/pricing", label: "Pricing" },
];

export async function AdminShell({
  name,
  roleName,
  children,
}: {
  name: string;
  roleName: string;
  children: React.ReactNode;
}) {
  const pathname = (await headers()).get("x-pathname") ?? "";
  return (
    <div className="mx-auto flex w-full max-w-6xl flex-1 flex-col px-4 py-6">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <div>
          <Link href="/admin" className="font-serif text-2xl no-underline">
            Lab admin
          </Link>
          <p className="text-sm text-muted">
            {name} · {roleName}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <ThemeToggle />
          <Link className="btn btn-ghost btn-small" href="/notebook">
            My notebook
          </Link>
          <form action={logout}>
            <button className="btn btn-ghost btn-small" type="submit">
              Sign out
            </button>
          </form>
        </div>
      </div>
      <nav className="mb-6 flex flex-wrap gap-x-4 gap-y-2" aria-label="Admin">
        {links.map((link) => {
          const active = link.href === "/admin" ? pathname === "/admin" : pathname.startsWith(link.href);
          return (
            <Link key={link.href} href={link.href} className="nav-link" aria-current={active ? "page" : undefined}>
              {link.label}
            </Link>
          );
        })}
      </nav>
      <div className="flex-1">{children}</div>
    </div>
  );
}
