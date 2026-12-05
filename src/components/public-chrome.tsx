import Link from "next/link";
import { headers } from "next/headers";
import { ThemeToggle } from "./theme-toggle";
import { getSession } from "@/lib/session";
import { siteName } from "@/lib/site";

const links = [
  { href: "/features", label: "Features" },
  { href: "/pricing", label: "Pricing" },
  { href: "/blog", label: "Journal" },
  { href: "/about", label: "About" },
  { href: "/contact", label: "Contact" },
];

function current(pathname: string, href: string) {
  if (href === "/") return pathname === "/";
  return pathname === href || pathname.startsWith(`${href}/`);
}

export async function PublicHeader() {
  const session = await getSession();
  const pathname = (await headers()).get("x-pathname") ?? "";
  return (
    <header className="border-b border-line">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-4">
        <Link href="/" className="font-serif text-2xl text-ink no-underline">
          {siteName}
        </Link>
        <nav className="flex flex-wrap items-center gap-4" aria-label="Public">
          {links.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              className="nav-link"
              aria-current={current(pathname, link.href) ? "page" : undefined}
            >
              {link.label}
            </Link>
          ))}
        </nav>
        <div className="flex items-center gap-2">
          <ThemeToggle />
          {session ? (
            <Link className="btn btn-primary btn-small" href={session.role === "USER" ? "/notebook" : "/admin"}>
              Open bench
            </Link>
          ) : (
            <Link className="btn btn-primary btn-small" href="/login">
              Sign in
            </Link>
          )}
        </div>
      </div>
    </header>
  );
}

export function PublicFooter() {
  return (
    <footer className="mt-auto border-t border-line">
      <div className="mx-auto grid max-w-6xl gap-6 px-4 py-10 md:grid-cols-3">
        <div>
          <p className="font-serif text-xl">{siteName}</p>
          <p className="mt-2 text-sm text-muted">
            A notebook aid. Drafts rearrange fields you typed. They are not findings, citations, or experiment protocols.
          </p>
        </div>
        <div>
          <p className="text-sm font-semibold">Notebook</p>
          <ul className="mt-2 grid gap-1 text-sm">
            <li><Link className="link" href="/features">How a draft is built</Link></li>
            <li><Link className="link" href="/pricing">Plans</Link></li>
            <li><Link className="link" href="/register">Create an account</Link></li>
          </ul>
        </div>
        <div>
          <p className="text-sm font-semibold">Lab</p>
          <ul className="mt-2 grid gap-1 text-sm">
            <li><Link className="link" href="/privacy">Privacy</Link></li>
            <li><Link className="link" href="/terms">Terms</Link></li>
            <li><Link className="link" href="/server-error">Server error page</Link></li>
          </ul>
        </div>
      </div>
    </footer>
  );
}
