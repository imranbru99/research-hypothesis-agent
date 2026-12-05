import { NextResponse } from "next/server";
import { getActor, hasPermission } from "@/lib/actor";
import { prisma } from "@/lib/prisma";
import { csvTable } from "@/lib/csv";
import { audit } from "@/lib/audit";

export async function GET() {
  const actor = await getActor();
  if (!actor || !hasPermission(actor, "export.csv")) {
    return new NextResponse("Forbidden", { status: 403 });
  }
  const rows = await prisma.studyQuestion.findMany({
    orderBy: { createdAt: "desc" },
    include: {
      user: { select: { email: true } },
      _count: { select: { variables: true, hypotheses: true, sources: true } },
    },
  });
  await audit(actor.id, "export.csv", "StudyQuestion", null, `${rows.length} questions`);
  const csv = csvTable(
    ["id", "title", "discipline", "status", "mechanism", "owner", "variables", "sources", "hypotheses", "created"],
    rows.map((row) => [
      row.id,
      row.title,
      row.discipline,
      row.status,
      row.mechanism,
      row.user.email,
      row._count.variables,
      row._count.sources,
      row._count.hypotheses,
      row.createdAt.toISOString(),
    ]),
  );
  return new NextResponse(csv, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": 'attachment; filename="questions.csv"',
    },
  });
}
