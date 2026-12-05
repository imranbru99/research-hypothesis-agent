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
  const rows = await prisma.hypothesis.findMany({
    orderBy: { createdAt: "desc" },
    include: { question: { select: { title: true } }, user: { select: { email: true } }, _count: { select: { sources: true } } },
  });
  await audit(actor.id, "export.csv", "Hypothesis", null, `${rows.length} hypotheses`);
  const csv = csvTable(
    ["id", "status", "revised", "text", "question", "owner", "sources", "created"],
    rows.map((row) => [
      row.id,
      row.status,
      row.revised ? "yes" : "no",
      row.text,
      row.question.title,
      row.user.email,
      row._count.sources,
      row.createdAt.toISOString(),
    ]),
  );
  return new NextResponse(csv, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": 'attachment; filename="hypotheses.csv"',
    },
  });
}
