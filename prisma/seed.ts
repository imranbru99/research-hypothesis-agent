import { hash } from "bcryptjs";
import { PrismaClient } from "@prisma/client";
import { loadEnvFile } from "../src/lib/env";
import { PERMISSIONS, ROLE_GRANTS } from "../src/lib/permissions";
import { assembleHypothesis } from "../src/lib/hypothesis";

loadEnvFile();

const prisma = new PrismaClient();

const accounts = [
  {
    email: "admin@hypothesis.test",
    name: "Lab Admin",
    password: "Admin12345!",
    role: "ADMIN",
    affiliation: "Hypothesis Bench",
    bio: "Keeps roles, the generator flag, and the job queue.",
  },
  {
    email: "staff@hypothesis.test",
    name: "Lab Staff",
    password: "Staff12345!",
    role: "STAFF",
    affiliation: "Methods office",
    bio: "Reviews notebooks. Cannot edit roles or delete accounts.",
  },
  {
    email: "user@hypothesis.test",
    name: "Notebook Researcher",
    password: "User12345!",
    role: "USER",
    affiliation: "Campus methods course",
    bio: "Keeps ordinary questions about commute, soil, and sleep.",
  },
] as const;

async function main() {
  for (const permission of PERMISSIONS) {
    await prisma.permission.upsert({
      where: { key: permission.key },
      update: { description: permission.description },
      create: permission,
    });
  }

  const roleIds: Record<string, string> = {};
  for (const name of ["ADMIN", "STAFF", "USER"] as const) {
    const description =
      name === "ADMIN"
        ? "Full lab administration, including roles and account deletion."
        : name === "STAFF"
          ? "PI and staff console. Cannot edit roles or delete accounts."
          : "Personal research notebook.";
    const role = await prisma.role.upsert({
      where: { name },
      update: { description },
      create: { name, description },
    });
    roleIds[name] = role.id;
    await prisma.rolePermission.deleteMany({ where: { roleId: role.id } });
    const granted = await prisma.permission.findMany({ where: { key: { in: [...ROLE_GRANTS[name]] } } });
    await prisma.rolePermission.createMany({
      data: granted.map((permission) => ({ roleId: role.id, permissionId: permission.id })),
    });
  }

  const userIds: Record<string, string> = {};
  for (const account of accounts) {
    const passwordHash = await hash(account.password, 10);
    const user = await prisma.user.upsert({
      where: { email: account.email },
      update: {
        name: account.name,
        affiliation: account.affiliation,
        bio: account.bio,
        passwordHash,
        roleId: roleIds[account.role],
      },
      create: {
        email: account.email,
        name: account.name,
        affiliation: account.affiliation,
        bio: account.bio,
        passwordHash,
        roleId: roleIds[account.role],
      },
    });
    userIds[account.role] = user.id;
  }

  await prisma.hypothesisSource.deleteMany();
  await prisma.hypothesis.deleteMany();
  await prisma.variable.deleteMany();
  await prisma.source.deleteMany();
  await prisma.studyQuestion.deleteMany();
  await prisma.job.deleteMany();
  await prisma.notification.deleteMany();
  await prisma.auditLog.deleteMany();
  await prisma.mediaAsset.deleteMany();
  await prisma.blogPost.deleteMany();
  await prisma.contactMessage.deleteMany();
  await prisma.testimonial.deleteMany();
  await prisma.pricingPlan.deleteMany();
  await prisma.setting.deleteMany();

  const researcherId = userIds.USER;
  const adminId = userIds.ADMIN;

  const commute = await prisma.studyQuestion.create({
    data: {
      title: "Morning commute and first-hour focus",
      prompt: "Does a longer morning commute reduce sustained focus during the first hour of desk work?",
      mechanism: "longer commutes consume attentional resources before focused work begins",
      discipline: "Cognitive science",
      status: "OPEN",
      userId: researcherId,
      variables: {
        create: [
          { role: "INDEPENDENT", name: "morning commute time", direction: "increases" },
          { role: "DEPENDENT", name: "sustained focus", direction: "decrease" },
        ],
      },
    },
    include: { variables: true },
  });

  const soil = await prisma.studyQuestion.create({
    data: {
      title: "Soil moisture and grain yield",
      prompt: "When soil moisture rises from a dry baseline toward field capacity, does grain yield rise with it?",
      mechanism: "available water supports photosynthesis and grain fill up to field capacity",
      discipline: "Agronomy",
      status: "OPEN",
      userId: researcherId,
      variables: {
        create: [
          { role: "INDEPENDENT", name: "soil moisture", direction: "increases" },
          { role: "DEPENDENT", name: "grain yield", direction: "increase" },
        ],
      },
    },
    include: { variables: true },
  });

  const sleep = await prisma.studyQuestion.create({
    data: {
      title: "Nightly sleep and next-day word recall",
      prompt: "Does a longer night of sleep improve recall of a word list studied the evening before?",
      mechanism: "a longer sleep bout leaves more time for consolidation of newly learned words",
      discipline: "Cognitive science",
      status: "OPEN",
      userId: researcherId,
      variables: {
        create: [
          { role: "INDEPENDENT", name: "nightly sleep duration", direction: "increases" },
          { role: "DEPENDENT", name: "next-day word recall", direction: "increase" },
        ],
      },
    },
    include: { variables: true },
  });

  const commuteSource = await prisma.source.create({
    data: {
      title: "Weekday commute diary, spring term",
      year: 2024,
      note: "Self-kept log of door-to-desk minutes and a 10-minute focus rating at the start of work. A notebook source, not a published paper.",
      userId: researcherId,
      questionId: commute.id,
    },
  });

  const soilSource = await prisma.source.create({
    data: {
      title: "Plot moisture and grain weight notes",
      year: 2023,
      note: "Three seasons of volumetric moisture at planting and harvested grain weight per plot. Ordinary agronomy records from a teaching field.",
      userId: researcherId,
      questionId: soil.id,
    },
  });

  const sleepSource = await prisma.source.create({
    data: {
      title: "Sleep duration and word-list recall sheet",
      year: 2025,
      note: "Paired nights of hours asleep with a 20-word recall score the next afternoon. Classroom lab, not a clinical trial.",
      userId: researcherId,
      questionId: sleep.id,
    },
  });

  const soilDraft = assembleHypothesis(soil.mechanism, soil.variables);
  const sleepDraft = assembleHypothesis(sleep.mechanism, sleep.variables);
  if ("error" in soilDraft || "error" in sleepDraft) {
    throw new Error("Seed hypotheses could not be assembled from stored fields.");
  }

  const soilHypothesis = await prisma.hypothesis.create({
    data: {
      text: soilDraft.text,
      status: "DRAFT",
      revised: false,
      questionId: soil.id,
      userId: researcherId,
    },
  });
  await prisma.hypothesisSource.create({
    data: { hypothesisId: soilHypothesis.id, sourceId: soilSource.id },
  });

  const sleepHypothesis = await prisma.hypothesis.create({
    data: {
      text: sleepDraft.text,
      status: "ACCEPTED",
      revised: false,
      questionId: sleep.id,
      userId: researcherId,
    },
  });
  await prisma.hypothesisSource.create({
    data: { hypothesisId: sleepHypothesis.id, sourceId: sleepSource.id },
  });

  await prisma.job.create({
    data: {
      type: "HYPOTHESIS_DRAFT",
      payload: JSON.stringify({ questionId: commute.id }),
      status: "PENDING",
      userId: researcherId,
    },
  });
  await prisma.job.create({
    data: {
      type: "HYPOTHESIS_DRAFT",
      payload: JSON.stringify({ questionId: sleep.id }),
      status: "DONE",
      attempts: 1,
      userId: researcherId,
      startedAt: new Date(Date.now() - 1000 * 60 * 60 * 24),
      finishedAt: new Date(Date.now() - 1000 * 60 * 60 * 23),
    },
  });

  await prisma.notification.create({
    data: {
      userId: researcherId,
      title: "Soil moisture draft is ready to review",
      body: soilDraft.text,
      read: false,
    },
  });
  await prisma.notification.create({
    data: {
      userId: adminId,
      title: "One draft is waiting in the queue",
      body: "The commute question is queued as HYPOTHESIS_DRAFT. Run jobs to assemble the sentence from its stored fields.",
      read: false,
    },
  });

  await prisma.auditLog.createMany({
    data: [
      { userId: researcherId, action: "question.create", entity: "StudyQuestion", entityId: commute.id, meta: commute.title },
      { userId: researcherId, action: "hypothesis.accept", entity: "Hypothesis", entityId: sleepHypothesis.id, meta: "ACCEPTED" },
      { userId: adminId, action: "setting.update", entity: "Setting", meta: "generatorEnabled=true" },
    ],
  });

  const settings = [
    ["siteName", "Hypothesis Bench"],
    ["supportEmail", "hello@hypothesis.test"],
    ["labName", "Ordinary Science Bench"],
    ["generatorEnabled", "true"],
  ] as const;
  for (const [key, value] of settings) {
    await prisma.setting.create({ data: { key, value } });
  }

  await prisma.blogPost.createMany({
    data: [
      {
        slug: "name-the-mechanism",
        title: "Name the mechanism before you draft",
        excerpt: "A hypothesis on this bench is a sentence with a because clause you wrote, not a citation the software invented.",
        published: true,
        publishedAt: new Date("2026-01-12T15:00:00.000Z"),
        authorId: adminId,
        content: `## The because clause is yours

Hypothesis Bench stores a research question, an independent variable, a dependent variable, and a mechanism. The draft job concatenates those fields into one sentence.

## What the sentence is for

Use it to see whether the claim you think you are testing is the claim you actually wrote down. Accept it when you want to keep working from that sentence. Edit it when the wording is wrong. Reject it when the link does not belong in the notebook.

## What it is not

The draft is not a literature search, not a p-value, and not a protocol. Ordinary topics such as commute time, soil moisture, and sleep belong here. The bench does not write wet-lab steps.`,
      },
      {
        slug: "variables-before-the-draft",
        title: "Put both variables on the question first",
        excerpt: "The generator refuses to invent a variable you did not store. Missing fields fail the job and leave a notice.",
        published: true,
        publishedAt: new Date("2026-02-03T15:00:00.000Z"),
        authorId: adminId,
        content: `## Independent, then dependent

An independent variable needs a name and a direction such as increases. A dependent variable needs a name and a direction that can follow the word will, such as decrease.

## One sentence, no hidden model

If morning commute time increases, sustained focus will decrease, because longer commutes consume attentional resources before focused work begins.

That shape is string assembly. Queue HYPOTHESIS_DRAFT, then run the job from the admin bench or with npm run jobs.

## Sources stay attached

A source is a title, a year, and a note. Linking it to a hypothesis records what you were looking at. It does not turn the note into a published finding.`,
      },
      {
        slug: "accept-means-keep",
        title: "Accepted means keep, not proven",
        excerpt: "Status is a notebook decision. Accepted, draft, and rejected describe what you want to carry forward.",
        published: true,
        publishedAt: new Date("2026-03-18T15:00:00.000Z"),
        authorId: staffIdSafe(userIds.STAFF),
        content: `## Three statuses

Draft means the sentence was assembled and is waiting. Accepted means you are willing to keep it in the notebook. Rejected means you do not want to build on it.

## Staff and admins

PIs can review every notebook from the admin console, run the job queue, and edit settings. They cannot change role permissions or delete accounts. Those two actions stay with admins.

## A flag for the whole lab

generatorEnabled is a setting. When it is off, new drafts are not written and a queued job fails with a clear reason.`,
      },
    ],
  });

  await prisma.testimonial.createMany({
    data: [
      {
        name: "Attention-lab researcher",
        role: "Graduate student",
        quote: "I stopped burying the mechanism in a paragraph. The commute question now says the direction out loud, and I can reject a draft without losing the diary.",
        published: true,
      },
      {
        name: "Field agronomist",
        role: "Teaching farm",
        quote: "Soil moisture and grain yield were already in my plot notes. The bench turned those two columns and my because clause into a sentence I can show a methods class.",
        published: true,
      },
      {
        name: "Course instructor",
        role: "Memory seminar",
        quote: "Students accept or edit the sleep draft themselves. The status is a decision about the notebook, and we still grade the source note separately.",
        published: true,
      },
    ],
  });

  await prisma.pricingPlan.createMany({
    data: [
      {
        name: "Bench",
        priceLabel: "$0",
        description: "A personal notebook for one researcher. Questions, sources, and queued drafts.",
        features: "One owner\nQuestions, variables, and sources\nAccept, edit, or reject\nNo card required",
        highlighted: false,
        sortOrder: 1,
      },
      {
        name: "Lab",
        priceLabel: "$18 / researcher",
        description: "A shared bench for a group. Staff can review drafts and run the job queue.",
        features: "Staff review\nJob runner in the console\nCSV export\nGenerator flag\nRoles stay with an admin",
        highlighted: true,
        sortOrder: 2,
      },
      {
        name: "Institute",
        priceLabel: "Talk with the lab",
        description: "Audit history, extra roles, and a named support contact for a department.",
        features: "Audit log\nCustom roles\nNamed support email\nSame deterministic drafts",
        highlighted: false,
        sortOrder: 3,
      },
    ],
  });

  await prisma.contactMessage.create({
    data: {
      name: "Campus methods office",
      email: "methods@hypothesis.test",
      subject: "Can a methods course use the bench?",
      message:
        "We want students to store a question, two variables, and a source note, then accept or reject the assembled sentence. We do not want the tool to invent citations.",
      status: "NEW",
    },
  });

  await prisma.mediaAsset.createMany({
    data: [
      {
        filename: "mark.svg",
        mimeType: "image/svg+xml",
        url: "/media/mark.svg",
        alt: "Hypothesis Bench monogram on a deep teal square",
        userId: adminId,
      },
      {
        filename: "commute-diary-note.txt",
        mimeType: "text/plain",
        url: "/media/mark.svg",
        alt: "Placeholder record for the spring commute diary cover mark",
        userId: researcherId,
      },
    ],
  });

  await prisma.auditLog.create({
    data: {
      userId: researcherId,
      action: "source.create",
      entity: "Source",
      entityId: commuteSource.id,
      meta: commuteSource.title,
    },
  });

  console.log("Seeded Hypothesis Bench.");
  console.log(`Commute question queued: ${commute.id}`);
  console.log(`Soil draft: ${soilHypothesis.id}`);
  console.log(`Sleep accepted: ${sleepHypothesis.id}`);
}

function staffIdSafe(id: string | undefined) {
  if (!id) throw new Error("Staff account missing");
  return id;
}

main()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
