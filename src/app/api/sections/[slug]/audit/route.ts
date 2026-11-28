import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { canEditSection } from "@/lib/auth";

export async function GET(_req: NextRequest, ctx: { params: Promise<{ slug: string }> }) {
  const { slug } = await ctx.params;
  const author = await db.author.findUnique({ where: { slug }, select: { id: true } });
  if (!author) return NextResponse.json({ error: "Раздел не найден" }, { status: 404 });
  const can = await canEditSection(author.id);
  if (!can) return NextResponse.json({ error: "Нет прав" }, { status: 403 });
  const logs = await db.auditLog.findMany({ where: { OR: [{ actor: `author:${slug}` }, { actor: "admin" }] }, orderBy: { createdAt: "desc" }, take: 100 });
  return NextResponse.json({ logs });
}
