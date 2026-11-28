import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { canEditSection } from "@/lib/auth";

export async function GET(_req: NextRequest, ctx: { params: Promise<{ slug: string }> }) {
  const { slug } = await ctx.params;
  const author = await db.author.findUnique({ where: { slug }, select: { id: true } });
  if (!author) return NextResponse.json({ error: "Раздел не найден" }, { status: 404 });
  const can = await canEditSection(author.id);
  if (!can) return NextResponse.json({ error: "Нет прав" }, { status: 403 });
  const cutoff = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
  const items = await db.character.findMany({ where: { authorId: author.id, deletedAt: { not: null, gte: cutoff } }, orderBy: { deletedAt: "desc" }, select: { id: true, name: true, type: true, deletedAt: true, slug: true } });
  return NextResponse.json({ items });
}

export async function DELETE(_req: NextRequest, ctx: { params: Promise<{ slug: string }> }) {
  const { slug } = await ctx.params;
  const author = await db.author.findUnique({ where: { slug }, select: { id: true } });
  if (!author) return NextResponse.json({ error: "Раздел не найден" }, { status: 404 });
  const can = await canEditSection(author.id);
  if (!can) return NextResponse.json({ error: "Нет прав" }, { status: 403 });
  const cutoff = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
  await db.character.deleteMany({ where: { authorId: author.id, deletedAt: { lt: cutoff } } });
  return NextResponse.json({ ok: true });
}
