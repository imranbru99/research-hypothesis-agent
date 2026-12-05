export const PERMISSIONS = [
  { key: "app.access", description: "Open the research notebook" },
  { key: "admin.access", description: "Open the lab admin console" },
  { key: "notebook.read", description: "Read questions, variables, sources, and hypotheses" },
  { key: "notebook.write", description: "Create and edit notebook records" },
  { key: "hypotheses.review", description: "Accept, edit, or reject hypotheses" },
  { key: "users.read", description: "Read user accounts" },
  { key: "users.write", description: "Create and edit user accounts" },
  { key: "users.delete", description: "Delete user accounts" },
  { key: "roles.read", description: "Read roles and permissions" },
  { key: "roles.write", description: "Create and edit roles" },
  { key: "settings.write", description: "Edit lab settings, including the generator flag" },
  { key: "jobs.read", description: "Read the job queue" },
  { key: "jobs.run", description: "Run pending hypothesis jobs" },
  { key: "blog.write", description: "Edit blog posts" },
  { key: "audit.read", description: "Read the audit log" },
  { key: "notifications.write", description: "Send and edit notifications" },
  { key: "export.csv", description: "Download CSV exports" },
  { key: "media.write", description: "Edit media records" },
  { key: "testimonials.write", description: "Edit testimonials" },
  { key: "pricing.write", description: "Edit pricing plans" },
  { key: "contacts.read", description: "Read contact messages" },
] as const;

export type PermissionKey = (typeof PERMISSIONS)[number]["key"];

const ALL = PERMISSIONS.map((item) => item.key);

export const ROLE_GRANTS: Record<"ADMIN" | "STAFF" | "USER", PermissionKey[]> = {
  ADMIN: ALL,
  STAFF: ALL.filter((key) => key !== "roles.write" && key !== "users.delete"),
  USER: ["app.access", "notebook.read", "notebook.write", "hypotheses.review"],
};

export const SYSTEM_ROLES = ["ADMIN", "STAFF", "USER"] as const;

export function isSystemRole(name: string) {
  return (SYSTEM_ROLES as readonly string[]).includes(name);
}
