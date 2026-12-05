"use server";

import { prisma } from "@/lib/prisma";
import { audit } from "@/lib/audit";
import type { FormState } from "@/lib/forms";
import { clip, isEmail, str } from "@/lib/text";
import { noticeRedirect } from "@/lib/http";

export async function sendContact(_prev: FormState, formData: FormData): Promise<FormState> {
  const company = str(formData, "company");
  if (company) noticeRedirect("/contact", "Message received. The lab will read it from the admin bench.");
  const name = clip(str(formData, "name"), 80);
  const email = str(formData, "email").toLowerCase();
  const subject = clip(str(formData, "subject"), 140);
  const message = clip(str(formData, "message"), 4000);
  if (name.length < 2) return { error: "Enter your name or office." };
  if (!isEmail(email)) return { error: "Enter a valid email." };
  if (subject.length < 3) return { error: "Enter a subject." };
  if (message.length < 12) return { error: "Write a message we can answer." };

  const row = await prisma.contactMessage.create({
    data: { name, email, subject, message, status: "NEW" },
  });
  await audit(null, "contact.create", "ContactMessage", row.id, subject);
  noticeRedirect("/contact", "Message received. The lab will read it from the admin bench.");
}
