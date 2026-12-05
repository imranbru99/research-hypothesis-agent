"use server";

import { compare, hash } from "bcryptjs";
import { prisma } from "@/lib/prisma";
import { audit } from "@/lib/audit";
import type { FormState } from "@/lib/forms";
import { hasPermission, requireActor } from "@/lib/actor";
import { ownsOrAdmin } from "@/lib/access";
import { errorRedirect, noticeRedirect, safeInternalPath } from "@/lib/http";
import { clip, isEmail, str, strList, yearOf } from "@/lib/text";
import {
  assembleHypothesis,
  isDirection,
  isHypothesisStatus,
  isVariableRole,
  QUESTION_STATUSES,
} from "@/lib/hypothesis";
import { enqueueHypothesisDraft } from "@/lib/jobs";
import { generatorEnabled } from "@/lib/settings";
import { setSessionCookie, signSession } from "@/lib/session";

function back(form: FormData, fallback: string) {
  return safeInternalPath(str(form, "returnTo"), fallback);
}

async function writer() {
  const actor = await requireActor();
  if (!hasPermission(actor, "notebook.write") && !hasPermission(actor, "admin.access")) {
    errorRedirect("/notebook", "You cannot edit the notebook.");
  }
  return actor;
}

async function reviewer() {
  const actor = await requireActor();
  if (!hasPermission(actor, "hypotheses.review") && !hasPermission(actor, "admin.access")) {
    errorRedirect("/notebook/hypotheses", "You cannot review hypotheses.");
  }
  return actor;
}

async function ownedQuestion(actorId: string, questionId: string, admin: boolean) {
  const question = await prisma.studyQuestion.findUnique({ where: { id: questionId } });
  if (!question || (!admin && question.userId !== actorId)) return null;
  return question;
}

export async function createQuestion(_prev: FormState, formData: FormData): Promise<FormState> {
  const actor = await writer();
  const title = clip(str(formData, "title"), 160);
  const prompt = clip(str(formData, "prompt"), 2000);
  const mechanism = clip(str(formData, "mechanism"), 500);
  const discipline = clip(str(formData, "discipline"), 80);
  const status = str(formData, "status") || "OPEN";
  if (title.length < 3) return { error: "Give the question a short title." };
  if (prompt.length < 10) return { error: "Write the research question in a full sentence." };
  if (mechanism.length < 8) return { error: "Name the mechanism you think connects the variables." };
  if (!(QUESTION_STATUSES as readonly string[]).includes(status)) return { error: "Choose an open or archived question." };

  let ownerId = actor.id;
  const requestedOwner = str(formData, "ownerId");
  if (requestedOwner && hasPermission(actor, "users.write")) {
    const owner = await prisma.user.findUnique({ where: { id: requestedOwner } });
    if (!owner) return { error: "Choose a researcher who owns this question." };
    ownerId = owner.id;
  }

  const question = await prisma.studyQuestion.create({
    data: { title, prompt, mechanism, discipline, status, userId: ownerId },
  });
  await audit(actor.id, "question.create", "StudyQuestion", question.id, title);
  const fallback = str(formData, "fromAdmin") === "1"
    ? `/admin/questions/${question.id}`
    : `/notebook/questions/${question.id}`;
  noticeRedirect(back(formData, fallback), "Question saved.");
}

export async function updateQuestion(_prev: FormState, formData: FormData): Promise<FormState> {
  const actor = await writer();
  const id = str(formData, "id");
  const question = await ownedQuestion(actor.id, id, hasPermission(actor, "admin.access"));
  if (!question) return { error: "That question is not in your notebook." };
  const title = clip(str(formData, "title"), 160);
  const prompt = clip(str(formData, "prompt"), 2000);
  const mechanism = clip(str(formData, "mechanism"), 500);
  const discipline = clip(str(formData, "discipline"), 80);
  const status = str(formData, "status");
  if (title.length < 3) return { error: "Give the question a short title." };
  if (prompt.length < 10) return { error: "Write the research question in a full sentence." };
  if (mechanism.length < 8) return { error: "Name the mechanism you think connects the variables." };
  if (!(QUESTION_STATUSES as readonly string[]).includes(status)) return { error: "Choose an open or archived question." };

  await prisma.studyQuestion.update({
    where: { id },
    data: { title, prompt, mechanism, discipline, status },
  });
  await audit(actor.id, "question.update", "StudyQuestion", id, title);
  noticeRedirect(back(formData, `/notebook/questions/${id}`), "Question updated.");
}

export async function deleteQuestion(formData: FormData) {
  const actor = await writer();
  const id = str(formData, "id");
  const question = await ownedQuestion(actor.id, id, hasPermission(actor, "admin.access"));
  if (!question) errorRedirect(back(formData, "/notebook/questions"), "That question is not in your notebook.");
  await prisma.studyQuestion.delete({ where: { id } });
  await audit(actor.id, "question.delete", "StudyQuestion", id, question.title);
  noticeRedirect(back(formData, "/notebook/questions"), "Question deleted.");
}

export async function createVariable(_prev: FormState, formData: FormData): Promise<FormState> {
  const actor = await writer();
  const questionId = str(formData, "questionId");
  const question = await ownedQuestion(actor.id, questionId, hasPermission(actor, "admin.access"));
  if (!question) return { error: "That question is not in your notebook." };
  const role = str(formData, "role");
  const name = clip(str(formData, "name"), 80);
  const direction = str(formData, "direction");
  if (!isVariableRole(role)) return { error: "Choose independent or dependent." };
  if (name.length < 2) return { error: "Name the variable." };
  if (!isDirection(role, direction)) return { error: "Choose a direction that fits this variable." };

  const variable = await prisma.variable.create({
    data: { role, name, direction, questionId },
  });
  await audit(actor.id, "variable.create", "Variable", variable.id, `${role}:${name}`);
  noticeRedirect(back(formData, `/notebook/questions/${questionId}`), "Variable added.");
}

export async function updateVariable(_prev: FormState, formData: FormData): Promise<FormState> {
  const actor = await writer();
  const id = str(formData, "id");
  const variable = await prisma.variable.findUnique({ where: { id }, include: { question: true } });
  if (!variable || !ownsOrAdmin(actor, variable.question.userId)) return { error: "That variable is not in your notebook." };
  const role = str(formData, "role");
  const name = clip(str(formData, "name"), 80);
  const direction = str(formData, "direction");
  if (!isVariableRole(role)) return { error: "Choose independent or dependent." };
  if (name.length < 2) return { error: "Name the variable." };
  if (!isDirection(role, direction)) return { error: "Choose a direction that fits this variable." };
  await prisma.variable.update({ where: { id }, data: { role, name, direction } });
  await audit(actor.id, "variable.update", "Variable", id, name);
  noticeRedirect(back(formData, `/notebook/questions/${variable.questionId}`), "Variable updated.");
}

export async function deleteVariable(formData: FormData) {
  const actor = await writer();
  const id = str(formData, "id");
  const variable = await prisma.variable.findUnique({ where: { id }, include: { question: true } });
  if (!variable || !ownsOrAdmin(actor, variable.question.userId)) {
    errorRedirect("/notebook/questions", "That variable is not in your notebook.");
  }
  await prisma.variable.delete({ where: { id } });
  await audit(actor.id, "variable.delete", "Variable", id, variable.name);
  noticeRedirect(back(formData, `/notebook/questions/${variable.questionId}`), "Variable removed.");
}

export async function createSource(_prev: FormState, formData: FormData): Promise<FormState> {
  const actor = await writer();
  const title = clip(str(formData, "title"), 200);
  const year = yearOf(str(formData, "year"));
  const note = clip(str(formData, "note"), 1000);
  const questionId = str(formData, "questionId");
  if (title.length < 2) return { error: "Give the source a title." };
  if (!year) return { error: "Enter a four-digit year between 1800 and 2100." };

  let ownerId = actor.id;
  let linkedQuestion: string | null = null;
  if (questionId) {
    const question = await ownedQuestion(actor.id, questionId, hasPermission(actor, "admin.access"));
    if (!question) return { error: "That question is not available for this source." };
    ownerId = question.userId;
    linkedQuestion = question.id;
  } else if (hasPermission(actor, "users.write")) {
    const requestedOwner = str(formData, "ownerId");
    if (requestedOwner) {
      const owner = await prisma.user.findUnique({ where: { id: requestedOwner } });
      if (!owner) return { error: "Choose the researcher who keeps this source." };
      ownerId = owner.id;
    }
  }

  const source = await prisma.source.create({
    data: { title, year, note, userId: ownerId, questionId: linkedQuestion },
  });
  await audit(actor.id, "source.create", "Source", source.id, title);
  const destination = str(formData, "fromAdmin") === "1"
    ? `/admin/sources/${source.id}`
    : `/notebook/sources/${source.id}`;
  noticeRedirect(back(formData, destination), "Source saved.");
}

export async function updateSource(_prev: FormState, formData: FormData): Promise<FormState> {
  const actor = await writer();
  const id = str(formData, "id");
  const existing = await prisma.source.findUnique({ where: { id } });
  if (!existing || !ownsOrAdmin(actor, existing.userId)) return { error: "That source is not in your notebook." };
  const title = clip(str(formData, "title"), 200);
  const year = yearOf(str(formData, "year"));
  const note = clip(str(formData, "note"), 1000);
  const questionId = str(formData, "questionId");
  if (title.length < 2) return { error: "Give the source a title." };
  if (!year) return { error: "Enter a four-digit year between 1800 and 2100." };

  let linked: string | null = null;
  if (questionId) {
    const question = await prisma.studyQuestion.findUnique({ where: { id: questionId } });
    if (!question || question.userId !== existing.userId) {
      return { error: "Link the source to a question owned by the same researcher." };
    }
    linked = question.id;
  }

  await prisma.source.update({ where: { id }, data: { title, year, note, questionId: linked } });
  await audit(actor.id, "source.update", "Source", id, title);
  noticeRedirect(back(formData, `/notebook/sources/${id}`), "Source updated.");
}

export async function deleteSource(formData: FormData) {
  const actor = await writer();
  const id = str(formData, "id");
  const existing = await prisma.source.findUnique({ where: { id } });
  if (!existing || !ownsOrAdmin(actor, existing.userId)) {
    errorRedirect("/notebook/sources", "That source is not in your notebook.");
  }
  await prisma.source.delete({ where: { id } });
  await audit(actor.id, "source.delete", "Source", id, existing.title);
  noticeRedirect(back(formData, "/notebook/sources"), "Source deleted.");
}

export async function queueHypothesisDraft(_prev: FormState, formData: FormData): Promise<FormState> {
  const actor = await writer();
  const questionId = str(formData, "questionId");
  const question = await prisma.studyQuestion.findUnique({
    where: { id: questionId },
    include: { variables: true },
  });
  if (!question || !ownsOrAdmin(actor, question.userId)) return { error: "That question is not in your notebook." };
  if (question.status !== "OPEN") return { error: "Archived questions do not queue new drafts." };
  if (!(await generatorEnabled())) {
    return { error: "The hypothesis generator is turned off. A lab admin can enable it in settings." };
  }
  const preview = assembleHypothesis(question.mechanism, question.variables);
  if ("error" in preview) return { error: preview.error };

  const { created } = await enqueueHypothesisDraft(question.id, actor.id);
  await audit(actor.id, "hypothesis.enqueue", "StudyQuestion", question.id, question.title);
  const destination = back(formData, `/notebook/questions/${question.id}`);
  noticeRedirect(
    destination,
    created
      ? "Draft queued. Run jobs from the admin bench, or npm run jobs, to write the sentence."
      : "A draft for this question is already queued.",
  );
}

export async function updateHypothesis(_prev: FormState, formData: FormData): Promise<FormState> {
  const actor = await reviewer();
  const id = str(formData, "id");
  const hypothesis = await prisma.hypothesis.findUnique({
    where: { id },
    include: { question: { include: { variables: true } } },
  });
  if (!hypothesis || !ownsOrAdmin(actor, hypothesis.userId)) return { error: "That hypothesis is not in your notebook." };
  const text = clip(str(formData, "text"), 2000);
  if (text.length < 10) return { error: "Keep a full hypothesis sentence." };
  const generated = assembleHypothesis(hypothesis.question.mechanism, hypothesis.question.variables);
  const revised = "text" in generated ? text !== generated.text : true;
  await prisma.hypothesis.update({ where: { id }, data: { text, revised } });
  await audit(actor.id, "hypothesis.update", "Hypothesis", id);
  noticeRedirect(back(formData, `/notebook/hypotheses/${id}`), "Hypothesis text saved.");
}

export async function setHypothesisStatus(formData: FormData) {
  const actor = await reviewer();
  const id = str(formData, "id");
  const status = str(formData, "status");
  if (!isHypothesisStatus(status)) errorRedirect("/notebook/hypotheses", "Choose draft, accepted, or rejected.");
  const hypothesis = await prisma.hypothesis.findUnique({ where: { id } });
  if (!hypothesis || !ownsOrAdmin(actor, hypothesis.userId)) {
    errorRedirect("/notebook/hypotheses", "That hypothesis is not in your notebook.");
  }
  await prisma.hypothesis.update({ where: { id }, data: { status } });
  const action =
    status === "ACCEPTED" ? "hypothesis.accept" : status === "REJECTED" ? "hypothesis.reject" : "hypothesis.update";
  await audit(actor.id, action, "Hypothesis", id, status);
  const label = status === "ACCEPTED" ? "accepted" : status === "REJECTED" ? "rejected" : "returned to draft";
  noticeRedirect(back(formData, `/notebook/hypotheses/${id}`), `Hypothesis ${label}.`);
}

export async function linkHypothesisSources(_prev: FormState, formData: FormData): Promise<FormState> {
  const actor = await writer();
  const id = str(formData, "id");
  const hypothesis = await prisma.hypothesis.findUnique({ where: { id } });
  if (!hypothesis || !ownsOrAdmin(actor, hypothesis.userId)) return { error: "That hypothesis is not in your notebook." };
  const sourceIds = [...new Set(strList(formData, "sourceIds"))];
  const sources = await prisma.source.findMany({
    where: { id: { in: sourceIds }, userId: hypothesis.userId },
    select: { id: true },
  });
  if (sources.length !== sourceIds.length) return { error: "Link only sources kept by the same researcher." };
  await prisma.hypothesisSource.deleteMany({ where: { hypothesisId: id } });
  if (sources.length) {
    await prisma.hypothesisSource.createMany({
      data: sources.map((source) => ({ hypothesisId: id, sourceId: source.id })),
    });
  }
  await audit(actor.id, "hypothesis.link", "Hypothesis", id, `${sources.length} sources`);
  noticeRedirect(back(formData, `/notebook/hypotheses/${id}`), "Sources linked.");
}

export async function deleteHypothesis(formData: FormData) {
  const actor = await writer();
  const id = str(formData, "id");
  const hypothesis = await prisma.hypothesis.findUnique({ where: { id } });
  if (!hypothesis || !ownsOrAdmin(actor, hypothesis.userId)) {
    errorRedirect("/notebook/hypotheses", "That hypothesis is not in your notebook.");
  }
  await prisma.hypothesis.delete({ where: { id } });
  await audit(actor.id, "hypothesis.delete", "Hypothesis", id);
  noticeRedirect(back(formData, "/notebook/hypotheses"), "Hypothesis deleted.");
}

export async function updateProfile(_prev: FormState, formData: FormData): Promise<FormState> {
  const actor = await requireActor();
  const name = clip(str(formData, "name"), 80);
  const affiliation = clip(str(formData, "affiliation"), 120);
  const bio = clip(str(formData, "bio"), 500);
  const password = str(formData, "password");
  const current = str(formData, "currentPassword");
  if (name.length < 2) return { error: "Enter your name." };
  if (!isEmail(actor.email)) return { error: "This account email is not usable." };

  const data: { name: string; affiliation: string; bio: string; passwordHash?: string } = {
    name,
    affiliation,
    bio,
  };
  if (password) {
    if (password.length < 8 || password.length > 72) return { error: "Use a password between 8 and 72 characters." };
    const user = await prisma.user.findUnique({ where: { id: actor.id } });
    if (!user || !(await compare(current, user.passwordHash))) {
      return { error: "Enter your current password to set a new one." };
    }
    data.passwordHash = await hash(password, 10);
  }

  await prisma.user.update({ where: { id: actor.id }, data });
  await setSessionCookie(
    await signSession({ sub: actor.id, email: actor.email, role: actor.roleName, name }),
  );
  await audit(actor.id, "profile.update", "User", actor.id);
  noticeRedirect("/notebook/profile", "Profile saved.");
}

export async function markNotificationRead(formData: FormData) {
  const actor = await requireActor();
  const id = str(formData, "id");
  const note = await prisma.notification.findUnique({ where: { id } });
  if (!note || note.userId !== actor.id) errorRedirect("/notebook/notifications", "That notice is not yours.");
  await prisma.notification.update({ where: { id }, data: { read: true } });
  noticeRedirect("/notebook/notifications", "Notice marked read.");
}

export async function markAllNotificationsRead() {
  const actor = await requireActor();
  await prisma.notification.updateMany({ where: { userId: actor.id, read: false }, data: { read: true } });
  noticeRedirect("/notebook/notifications", "All notices marked read.");
}
