import Link from "next/link";
import { labelize } from "@/lib/text";

export const PAGE_SIZE = 10;

export function pageHref(pathname: string, current: Record<string, string | undefined>, page: number) {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(current)) {
    if (value) params.set(key, value);
  }
  if (page > 1) params.set("page", String(page));
  const query = params.toString();
  return query ? `${pathname}?${query}` : pathname;
}

export function QueryBanner({ error, notice }: { error?: string; notice?: string }) {
  if (!error && !notice) return null;
  return (
    <div className="mb-4 grid gap-3">
      {error ? (
        <p className="banner banner-error" role="alert">
          {error}
        </p>
      ) : null}
      {notice ? (
        <p className="banner banner-ok" role="status">
          {notice}
        </p>
      ) : null}
    </div>
  );
}

export function PageIntro({
  eyebrow,
  title,
  lede,
  actions,
}: {
  eyebrow?: string;
  title: string;
  lede?: string;
  actions?: React.ReactNode;
}) {
  return (
    <header className="mb-8 flex flex-wrap items-end justify-between gap-4">
      <div className="max-w-2xl">
        {eyebrow ? <p className="eyebrow">{eyebrow}</p> : null}
        <h1 className="mt-1 text-4xl tracking-tight">{title}</h1>
        {lede ? <p className="mt-3 text-muted">{lede}</p> : null}
      </div>
      {actions ? <div className="flex flex-wrap gap-2">{actions}</div> : null}
    </header>
  );
}

export function Field({
  label,
  name,
  type = "text",
  defaultValue = "",
  required = false,
  hint,
  autoComplete,
  idPrefix = "field",
}: {
  label: string;
  name: string;
  type?: string;
  defaultValue?: string;
  required?: boolean;
  hint?: string;
  autoComplete?: string;
  idPrefix?: string;
}) {
  const id = `${idPrefix}-${name}`;
  return (
    <div className="grid gap-1">
      <label htmlFor={id} className="text-sm font-semibold">
        {label}
      </label>
      <input
        id={id}
        name={name}
        type={type}
        defaultValue={defaultValue}
        required={required}
        autoComplete={autoComplete}
        className="field"
      />
      {hint ? <p className="text-xs text-muted">{hint}</p> : null}
    </div>
  );
}

export function TextArea({
  label,
  name,
  defaultValue = "",
  required = false,
  hint,
  rows = 6,
  idPrefix = "field",
}: {
  label: string;
  name: string;
  defaultValue?: string;
  required?: boolean;
  hint?: string;
  rows?: number;
  idPrefix?: string;
}) {
  const id = `${idPrefix}-${name}`;
  return (
    <div className="grid gap-1">
      <label htmlFor={id} className="text-sm font-semibold">
        {label}
      </label>
      <textarea id={id} name={name} defaultValue={defaultValue} required={required} rows={rows} className="area" />
      {hint ? <p className="text-xs text-muted">{hint}</p> : null}
    </div>
  );
}

export function SelectField({
  label,
  name,
  options,
  defaultValue = "",
  required = false,
  hint,
  idPrefix = "field",
}: {
  label: string;
  name: string;
  options: { value: string; label: string }[];
  defaultValue?: string;
  required?: boolean;
  hint?: string;
  idPrefix?: string;
}) {
  const id = `${idPrefix}-${name}`;
  return (
    <div className="grid gap-1">
      <label htmlFor={id} className="text-sm font-semibold">
        {label}
      </label>
      <select id={id} name={name} defaultValue={defaultValue} required={required} className="select">
        {options.map((option) => (
          <option key={option.value || "empty"} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
      {hint ? <p className="text-xs text-muted">{hint}</p> : null}
    </div>
  );
}

export function Checkbox({
  label,
  name,
  defaultChecked = false,
  value = "on",
}: {
  label: string;
  name: string;
  defaultChecked?: boolean;
  value?: string;
}) {
  return (
    <label className="flex items-start gap-2 text-sm">
      <input type="checkbox" name={name} value={value} defaultChecked={defaultChecked} className="mt-1" />
      <span>{label}</span>
    </label>
  );
}

export function Empty({ title, body, href, action }: { title: string; body: string; href?: string; action?: string }) {
  return (
    <div className="card">
      <h2 className="text-2xl">{title}</h2>
      <p className="mt-2 text-muted">{body}</p>
      {href && action ? (
        <Link className="btn btn-primary mt-4" href={href}>
          {action}
        </Link>
      ) : null}
    </div>
  );
}

export function Pager({
  page,
  total,
  pathname,
  params,
}: {
  page: number;
  total: number;
  pathname: string;
  params: Record<string, string | undefined>;
}) {
  const pages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  if (total <= PAGE_SIZE) return null;
  return (
    <nav className="mt-4 flex items-center justify-between gap-3" aria-label="Pagination">
      {page > 1 ? (
        <Link className="btn btn-ghost btn-small" href={pageHref(pathname, params, page - 1)}>
          Previous
        </Link>
      ) : (
        <span />
      )}
      <p className="text-sm text-muted">
        Page {page} of {pages}
      </p>
      {page < pages ? (
        <Link className="btn btn-ghost btn-small" href={pageHref(pathname, params, page + 1)}>
          Next
        </Link>
      ) : (
        <span />
      )}
    </nav>
  );
}

export function ForbiddenNote({ permission }: { permission: string }) {
  return (
    <div className="card">
      <h1 className="text-3xl">Not available for your role</h1>
      <p className="mt-2 text-muted">This screen needs the {permission} permission stored on your role.</p>
      <Link className="btn btn-ghost mt-4" href="/admin">
        Back to admin
      </Link>
    </div>
  );
}

export function StatusPill({ value }: { value: string }) {
  return <span className={`pill pill-${value.toLowerCase()}`}>{labelize(value)}</span>;
}

export function SearchForm({
  pathname,
  q,
  placeholder,
  status,
  statuses,
}: {
  pathname: string;
  q: string;
  placeholder: string;
  status?: string;
  statuses?: { value: string; label: string }[];
}) {
  return (
    <form action={pathname} className="mb-4 flex flex-wrap items-end gap-2" method="get">
      <div className="min-w-56 flex-1">
        <label className="text-sm font-semibold" htmlFor={`${pathname}-q`}>
          Search
        </label>
        <input id={`${pathname}-q`} className="field mt-1" name="q" defaultValue={q} placeholder={placeholder} />
      </div>
      {statuses ? (
        <div>
          <label className="text-sm font-semibold" htmlFor={`${pathname}-status`}>
            Status
          </label>
          <select id={`${pathname}-status`} className="select mt-1" name="status" defaultValue={status ?? ""}>
            {statuses.map((item) => (
              <option key={item.value || "any"} value={item.value}>
                {item.label}
              </option>
            ))}
          </select>
        </div>
      ) : null}
      <button className="btn btn-ghost" type="submit">
        Filter
      </button>
    </form>
  );
}
