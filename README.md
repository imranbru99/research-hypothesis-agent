# Hypothesis Bench

A lab notebook for research questions, variables, and sources. The hypothesis generator is deterministic string assembly. It does not call a paid model and it does not invent citations.

A saved draft has this shape when one independent and one dependent are stored:

`If [independent] [direction], [dependent] will [direction], because [mechanism].`

Example from the seed:

`If morning commute time increases, sustained focus will decrease, because longer commutes consume attentional resources before focused work begins.`

This is a notebook aid. Accepting a sentence means you want to keep it. It is not a finding and not a protocol.

Website: https://imrandev.bd

## Features

- **Questions.** Each question has a title, the question text, a discipline, a status of open or archived, and a mechanism. Archiving stops new drafts without deleting the history.
- **Variables.** Role is independent or dependent. Direction for an independent variable is a verb such as increases. Direction for a dependent variable is what follows “will”, such as decrease.
- **Sources.** Title, year, and a note. Attach a source to a question, then link it to a hypothesis when you decide the sentence should carry that reference. The note is yours. The bench does not look up a DOI.
- **Jobs and the generator flag.** Queue HYPOTHESIS_DRAFT from the question. An admin or staff member runs the queue from the jobs screen, or anyone with the database can run npm run jobs. If generatorEnabled is false, the job fails and the researcher gets a notice.
- **Review.** Accept, edit, or reject. Editing the text marks the hypothesis as revised so you can see it no longer matches the assembled sentence. Linked sources stay on the record.
- **Soil moisture draft is ready to review.** The commute question is queued as HYPOTHESIS_DRAFT. Run jobs to assemble the sentence from its stored fields.

## Stack

Next.js 15 App Router, TypeScript, Tailwind CSS, Prisma, SQLite, bcryptjs, and jose (httpOnly JWT). Permissions are rows in the database. The job table runs `HYPOTHESIS_DRAFT`.

## Setup

```bash
npm install
npx prisma db push
npm run db:seed
npm run dev
```

Copy `.env.example` to `.env` if you do not already have one. `JWT_SECRET` must be at least 16 characters. The database file is `prisma/dev.db`.

## Seeded accounts

| Role | Email | Password |
| --- | --- | --- |
| Admin | admin@hypothesis.test | Admin12345! |
| Staff (PI) | staff@hypothesis.test | Staff12345! |
| Researcher | user@hypothesis.test | User12345! |

Staff can use the admin console. Staff cannot edit roles and cannot delete users. Those two permissions stay on the admin role.

The researcher notebook includes three ordinary questions: commute time and focus, soil moisture and yield, and sleep and recall. Sleep is an accepted hypothesis. Soil is a draft. Commute is queued and has no saved hypothesis until you run jobs.

## Generator

1. Store a question with a mechanism.
2. Add an independent variable (direction such as `increases`) and a dependent variable (direction such as `decrease`).
3. Queue **Hypothesis draft** on the question. That inserts a `HYPOTHESIS_DRAFT` job. It does not write the sentence by itself.
4. Run the queue:

```bash
npm run jobs
```

Or open **Admin → Jobs** and press **Run pending jobs**. The same `processPendingJobs` function handles both.

`generatorEnabled` is a setting. When it is false, the queue action refuses and a pending job fails with “Hypothesis generator is disabled.”

The question page shows a live preview from the same function the job uses. The preview is not saved. The hypothesis row is created only by the job.

After a draft exists you can accept it, edit the text, reject it, and link sources. Editing the text marks the row as revised when it no longer matches the assembled sentence.

## Scripts

- `npm run dev` — local server
- `npm run build` — production build
- `npm run jobs` — process pending jobs
- `npm run db:push` — apply the Prisma schema to SQLite
- `npm run db:seed` — reset demo content and accounts
- `npm run lint` — ESLint

## Routes

Public: `/`, `/about`, `/features`, `/pricing`, `/blog`, `/blog/[slug]`, `/contact`, `/privacy`, `/terms`, `/login`, `/register`, `/forbidden`, `/server-error`.

Notebook: `/notebook`, `/notebook/questions`, `/notebook/questions/new`, `/notebook/questions/[id]`, `/notebook/sources`, `/notebook/sources/new`, `/notebook/sources/[id]`, `/notebook/hypotheses`, `/notebook/hypotheses/[id]`, `/notebook/notifications`, `/notebook/profile`.

Admin: `/admin` plus questions, variables, sources, hypotheses, users, roles, audit, jobs, settings, blog, notifications, export, media, messages, testimonials, and pricing. CSV downloads are `/admin/export/questions` and `/admin/export/hypotheses`.

Failed renders use `src/app/error.tsx`. `/server-error` is a normal page that explains that stop. There is no `/500` route.

## Contact

Imran Ahmed
Email: me@imrandev.bd
GitHub: https://github.com/imranbru99
