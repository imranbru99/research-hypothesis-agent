"use server";

import { hash } from "bcryptjs";
import { prisma } from "@/lib/prisma";
import { audit } from "@/lib/audit";
import type { FormState } from "@/lib/forms";
import { hasPermission, requirePermission } from "@/lib/actor";
import { errorRedirect, noticeRedirect, safeInternalPath } from "@/lib/http";
import { checked, clip, isEmail, roleNameOf, slugify, str, strList } from "@/lib/text";
import { isSystemRole, PERMISSIONS, type PermissionKey } from "@/lib/permissions";
import { SETTING_KEYS } from "@/lib/settings";
import { processPendingJobs } from "@/lib/jobs";

function back(form: FormData, fallback: string) {
  return safeInternalPath(str(form, "returnTo"), fallback);
}

const permissionKeys = new Set(PERMISSIONS.map((item) => item.key));

export async function saveUser(_prev: FormState, formData: FormData): Promise<FormState> {
  const actor = await requirePermission("users.write", "/admin/users");
  const id = str(formData, "id");
  const name = clip(str(formData, "name"), 80);
  const email = str(formData, "email").toLowerCase();
  const affiliation = clip(str(formData, "affiliation"), 120);
  const bio = clip(str(formData, "bio"), 500);
  const password = str(formData, "password");
  const roleId = str(formData, "roleId");
  if (name.length < 2) return { error: "Enter a name." };
  if (!isEmail(email)) return { error: "Enter a valid email." };
  if (password && (password.length < 8 || password.length > 72)) {
    return { error: "Use a password between 8 and 72 characters." };
  }

  const emailOwner = await prisma.user.findUnique({ where: { email } });
  if (emailOwner && emailOwner.id !== id) return { error: "That email is already in use." };

  const canAssignRole = hasPermission(actor, "roles.write");
  let resolvedRoleId = roleId;
  if (!canAssignRole) {
    if (id) {
      const existing = await prisma.user.findUnique({ where: { id } });
      if (!existing) return { error: "That account was not found." };
      resolvedRoleId = existing.roleId;
    } else {
      const userRole = await prisma.role.findUnique({ where: { name: "USER" } });
      if (!userRole) return { error: "The researcher role is missing." };
      resolvedRoleId = userRole.id;
    }
  } else {
    const role = await prisma.role.findUnique({ where: { id: roleId } });
    if (!role) return { error: "Choose a role." };
  }

  if (id && id === actor.id) {
    const nextRole = await prisma.role.findUnique({ where: { id: resolvedRoleId } });
    if (nextRole && nextRole.name !== "ADMIN") {
      const admins = await prisma.user.count({ where: { role: { name: "ADMIN" } } });
      if (admins <= 1 && actor.roleName === "ADMIN") {
        return { error: "Keep at least one admin account." };
      }
    }
  }

  const passwordHash = password ? await hash(password, 10) : undefined;
  if (id) {
    if (!passwordHash && !id) return { error: "Set a password for a new account." };
    await prisma.user.update({
      where: { id },
      data: { name, email, affiliation, bio, roleId: resolvedRoleId, ...(passwordHash ? { passwordHash } : {}) },
    });
    await audit(actor.id, "user.update", "User", id, email);
    noticeRedirect("/admin/users", "Account updated.");
  }

  if (!passwordHash) return { error: "Set a password for a new account." };
  const created = await prisma.user.create({
    data: { name, email, affiliation, bio, roleId: resolvedRoleId, passwordHash },
  });
  await audit(actor.id, "user.create", "User", created.id, email);
  noticeRedirect("/admin/users", "Account created.");
}

export async function deleteUser(formData: FormData) {
  const actor = await requirePermission("users.delete", "/admin/users");
  const id = str(formData, "id");
  if (id === actor.id) errorRedirect("/admin/users", "You cannot delete the account you are using.");
  const user = await prisma.user.findUnique({ where: { id }, include: { role: true } });
  if (!user) errorRedirect("/admin/users", "That account was not found.");
  if (user.role.name === "ADMIN") {
    const admins = await prisma.user.count({ where: { role: { name: "ADMIN" } } });
    if (admins <= 1) errorRedirect("/admin/users", "Keep at least one admin account.");
  }
  await prisma.user.delete({ where: { id } });
  await audit(actor.id, "user.delete", "User", id, user.email);
  noticeRedirect("/admin/users", "Account deleted.");
}

export async function saveRole(_prev: FormState, formData: FormData): Promise<FormState> {
  const actor = await requirePermission("roles.write", "/admin/roles");
  const id = str(formData, "id");
  const description = clip(str(formData, "description"), 240);
  let name = roleNameOf(str(formData, "name"));
  if (name.length < 2) return { error: "Use a role name with letters or numbers." };

  const keys = strList(formData, "permissions").filter((key): key is PermissionKey => permissionKeys.has(key as PermissionKey));
  if (!keys.length) return { error: "Grant at least one permission." };

  if (id) {
    const existing = await prisma.role.findUnique({ where: { id } });
    if (!existing) return { error: "That role was not found." };
    if (isSystemRole(existing.name)) name = existing.name;
    if (existing.name === "ADMIN" && !keys.includes("admin.access")) {
      return { error: "The admin role must keep admin access." };
    }
    if (existing.name === "ADMIN" && !keys.includes("roles.write")) {
      return { error: "The admin role must keep role editing." };
    }
    const duplicate = await prisma.role.findUnique({ where: { name } });
    if (duplicate && duplicate.id !== id) return { error: "A role with that name already exists." };
    await prisma.role.update({ where: { id }, data: { name, description } });
    await prisma.rolePermission.deleteMany({ where: { roleId: id } });
    const permissions = await prisma.permission.findMany({ where: { key: { in: keys } } });
    await prisma.rolePermission.createMany({
      data: permissions.map((permission) => ({ roleId: id, permissionId: permission.id })),
    });
    await audit(actor.id, "role.update", "Role", id, name);
    noticeRedirect(`/admin/roles/${id}`, "Role saved.");
  }

  const duplicate = await prisma.role.findUnique({ where: { name } });
  if (duplicate) return { error: "A role with that name already exists." };
  const role = await prisma.role.create({ data: { name, description } });
  const permissions = await prisma.permission.findMany({ where: { key: { in: keys } } });
  await prisma.rolePermission.createMany({
    data: permissions.map((permission) => ({ roleId: role.id, permissionId: permission.id })),
  });
  await audit(actor.id, "role.create", "Role", role.id, name);
  noticeRedirect(`/admin/roles/${role.id}`, "Role created.");
}

export async function deleteRole(formData: FormData) {
  const actor = await requirePermission("roles.write", "/admin/roles");
  const id = str(formData, "id");
  const role = await prisma.role.findUnique({ where: { id }, include: { _count: { select: { users: true } } } });
  if (!role) errorRedirect("/admin/roles", "That role was not found.");
  if (isSystemRole(role.name)) errorRedirect("/admin/roles", "System roles stay in place.");
  if (role._count.users > 0) errorRedirect(`/admin/roles/${id}`, "Move accounts off this role before deleting it.");
  await prisma.role.delete({ where: { id } });
  await audit(actor.id, "role.delete", "Role", id, role.name);
  noticeRedirect("/admin/roles", "Role deleted.");
}

export async function saveSettings(_prev: FormState, formData: FormData): Promise<FormState> {
  const actor = await requirePermission("settings.write", "/admin/settings");
  const siteName = clip(str(formData, "siteName"), 80);
  const supportEmail = str(formData, "supportEmail").toLowerCase();
  const labName = clip(str(formData, "labName"), 80);
  if (siteName.length < 2) return { error: "Enter a site name." };
  if (!isEmail(supportEmail)) return { error: "Enter a support email." };
  if (labName.length < 2) return { error: "Enter a lab name." };
  const values: Record<(typeof SETTING_KEYS)[number], string> = {
    siteName,
    supportEmail,
    labName,
    generatorEnabled: checked(formData, "generatorEnabled") ? "true" : "false",
  };
  for (const key of SETTING_KEYS) {
    await prisma.setting.upsert({
      where: { key },
      update: { value: values[key] },
      create: { key, value: values[key] },
    });
  }
  await audit(actor.id, "setting.update", "Setting", null, `generatorEnabled=${values.generatorEnabled}`);
  noticeRedirect("/admin/settings", "Settings saved.");
}

export async function runJobs() {
  const actor = await requirePermission("jobs.run", "/admin/jobs");
  const result = await processPendingJobs();
  await audit(
    actor.id,
    "job.run",
    "Job",
    null,
    `processed=${result.processed};done=${result.done};failed=${result.failed}`,
  );
  noticeRedirect(
    "/admin/jobs",
    `Processed ${result.processed} job(s): ${result.done} done, ${result.failed} failed.`,
  );
}

export async function saveBlog(_prev: FormState, formData: FormData): Promise<FormState> {
  const actor = await requirePermission("blog.write", "/admin/blog");
  const id = str(formData, "id");
  const title = clip(str(formData, "title"), 160);
  const excerpt = clip(str(formData, "excerpt"), 240);
  const content = clip(str(formData, "content"), 12000);
  let slug = slugify(str(formData, "slug") || title);
  const published = checked(formData, "published");
  if (title.length < 3) return { error: "Enter a title." };
  if (excerpt.length < 10) return { error: "Write a short excerpt." };
  if (content.length < 40) return { error: "Write the journal note." };

  const existingSlug = await prisma.blogPost.findUnique({ where: { slug } });
  if (existingSlug && existingSlug.id !== id) slug = `${slug}-${Date.now().toString().slice(-4)}`;

  if (id) {
    const current = await prisma.blogPost.findUnique({ where: { id } });
    if (!current) return { error: "That journal note was not found." };
    await prisma.blogPost.update({
      where: { id },
      data: {
        title,
        excerpt,
        content,
        slug,
        published,
        publishedAt: published ? current.publishedAt ?? new Date() : null,
      },
    });
    await audit(actor.id, "blog.update", "BlogPost", id, slug);
    noticeRedirect(`/admin/blog/${id}`, "Journal note saved.");
  }

  const created = await prisma.blogPost.create({
    data: {
      title,
      excerpt,
      content,
      slug,
      published,
      publishedAt: published ? new Date() : null,
      authorId: actor.id,
    },
  });
  await audit(actor.id, "blog.create", "BlogPost", created.id, slug);
  noticeRedirect(`/admin/blog/${created.id}`, "Journal note created.");
}

export async function deleteBlog(formData: FormData) {
  const actor = await requirePermission("blog.write", "/admin/blog");
  const id = str(formData, "id");
  const post = await prisma.blogPost.findUnique({ where: { id } });
  if (!post) errorRedirect("/admin/blog", "That journal note was not found.");
  await prisma.blogPost.delete({ where: { id } });
  await audit(actor.id, "blog.delete", "BlogPost", id, post.slug);
  noticeRedirect("/admin/blog", "Journal note deleted.");
}

export async function sendNotification(_prev: FormState, formData: FormData): Promise<FormState> {
  const actor = await requirePermission("notifications.write", "/admin/notifications");
  const userId = str(formData, "userId");
  const title = clip(str(formData, "title"), 120);
  const body = clip(str(formData, "body"), 1000);
  if (title.length < 3) return { error: "Enter a title." };
  if (body.length < 3) return { error: "Write the notice." };
  const user = await prisma.user.findUnique({ where: { id: userId } });
  if (!user) return { error: "Choose a recipient." };
  const note = await prisma.notification.create({ data: { userId, title, body } });
  await audit(actor.id, "notification.create", "Notification", note.id, title);
  noticeRedirect("/admin/notifications", "Notice sent.");
}

export async function deleteNotification(formData: FormData) {
  const actor = await requirePermission("notifications.write", "/admin/notifications");
  const id = str(formData, "id");
  const note = await prisma.notification.findUnique({ where: { id } });
  if (!note) errorRedirect("/admin/notifications", "That notice was not found.");
  await prisma.notification.delete({ where: { id } });
  await audit(actor.id, "notification.delete", "Notification", id, note.title);
  noticeRedirect(back(formData, "/admin/notifications"), "Notice deleted.");
}

export async function saveTestimonial(_prev: FormState, formData: FormData): Promise<FormState> {
  const actor = await requirePermission("testimonials.write", "/admin/testimonials");
  const id = str(formData, "id");
  const name = clip(str(formData, "name"), 80);
  const role = clip(str(formData, "role"), 80);
  const quote = clip(str(formData, "quote"), 500);
  const published = checked(formData, "published");
  if (name.length < 2 || role.length < 2 || quote.length < 12) {
    return { error: "Enter a name, role, and a quote of at least a sentence." };
  }
  if (id) {
    await prisma.testimonial.update({ where: { id }, data: { name, role, quote, published } });
    await audit(actor.id, "testimonial.update", "Testimonial", id);
    noticeRedirect("/admin/testimonials", "Testimonial saved.");
  }
  const created = await prisma.testimonial.create({ data: { name, role, quote, published } });
  await audit(actor.id, "testimonial.create", "Testimonial", created.id);
  noticeRedirect("/admin/testimonials", "Testimonial added.");
}

export async function deleteTestimonial(formData: FormData) {
  const actor = await requirePermission("testimonials.write", "/admin/testimonials");
  const id = str(formData, "id");
  await prisma.testimonial.delete({ where: { id } }).catch(() => null);
  await audit(actor.id, "testimonial.delete", "Testimonial", id);
  noticeRedirect("/admin/testimonials", "Testimonial removed.");
}

export async function savePricing(_prev: FormState, formData: FormData): Promise<FormState> {
  const actor = await requirePermission("pricing.write", "/admin/pricing");
  const id = str(formData, "id");
  const name = clip(str(formData, "name"), 60);
  const priceLabel = clip(str(formData, "priceLabel"), 40);
  const description = clip(str(formData, "description"), 240);
  const features = clip(str(formData, "features"), 1000);
  const sortOrder = Number(str(formData, "sortOrder") || "0");
  const highlighted = checked(formData, "highlighted");
  if (name.length < 2 || priceLabel.length < 1 || description.length < 8) {
    return { error: "Enter a plan name, price label, and description." };
  }
  if (!Number.isFinite(sortOrder)) return { error: "Sort order must be a number." };
  const data = { name, priceLabel, description, features, highlighted, sortOrder: Math.round(sortOrder) };
  if (id) {
    await prisma.pricingPlan.update({ where: { id }, data });
    await audit(actor.id, "pricing.update", "PricingPlan", id, name);
    noticeRedirect("/admin/pricing", "Plan saved.");
  }
  const created = await prisma.pricingPlan.create({ data });
  await audit(actor.id, "pricing.create", "PricingPlan", created.id, name);
  noticeRedirect("/admin/pricing", "Plan added.");
}

export async function deletePricing(formData: FormData) {
  const actor = await requirePermission("pricing.write", "/admin/pricing");
  const id = str(formData, "id");
  await prisma.pricingPlan.delete({ where: { id } }).catch(() => null);
  await audit(actor.id, "pricing.delete", "PricingPlan", id);
  noticeRedirect("/admin/pricing", "Plan removed.");
}

export async function updateContact(formData: FormData) {
  const actor = await requirePermission("contacts.read", "/admin/messages");
  const id = str(formData, "id");
  const status = str(formData, "status");
  if (!["NEW", "READ", "ARCHIVED"].includes(status)) errorRedirect("/admin/messages", "Choose a message status.");
  const message = await prisma.contactMessage.findUnique({ where: { id } });
  if (!message) errorRedirect("/admin/messages", "That message was not found.");
  await prisma.contactMessage.update({ where: { id }, data: { status } });
  await audit(actor.id, "contact.update", "ContactMessage", id, status);
  noticeRedirect("/admin/messages", "Message updated.");
}

export async function deleteContact(formData: FormData) {
  const actor = await requirePermission("contacts.read", "/admin/messages");
  const id = str(formData, "id");
  await prisma.contactMessage.delete({ where: { id } }).catch(() => null);
  await audit(actor.id, "contact.delete", "ContactMessage", id);
  noticeRedirect("/admin/messages", "Message deleted.");
}

export async function saveMedia(_prev: FormState, formData: FormData): Promise<FormState> {
  const actor = await requirePermission("media.write", "/admin/media");
  const id = str(formData, "id");
  const filename = clip(str(formData, "filename"), 120);
  const mimeType = clip(str(formData, "mimeType"), 80);
  const url = clip(str(formData, "url"), 240);
  const alt = clip(str(formData, "alt"), 180);
  if (filename.length < 1 || mimeType.length < 3) return { error: "Enter a filename and mime type." };
  if (!(url.startsWith("/") || url.startsWith("https://"))) {
    return { error: "Use a site path or an https URL." };
  }
  if (id) {
    await prisma.mediaAsset.update({ where: { id }, data: { filename, mimeType, url, alt } });
    await audit(actor.id, "media.update", "MediaAsset", id, filename);
    noticeRedirect("/admin/media", "Media record saved.");
  }
  const created = await prisma.mediaAsset.create({
    data: { filename, mimeType, url, alt, userId: actor.id },
  });
  await audit(actor.id, "media.create", "MediaAsset", created.id, filename);
  noticeRedirect("/admin/media", "Media record added.");
}

export async function deleteMedia(formData: FormData) {
  const actor = await requirePermission("media.write", "/admin/media");
  const id = str(formData, "id");
  await prisma.mediaAsset.delete({ where: { id } }).catch(() => null);
  await audit(actor.id, "media.delete", "MediaAsset", id);
  noticeRedirect("/admin/media", "Media record removed.");
}
