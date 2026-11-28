import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { canEditSection, getSession } from "@/lib/auth";

export async function POST(_req: NextRequest, ctx: { params: Promise<{ id: string }> }) {
  const { id } = await ctx.params;
  const char = await db.character.findUnique({ where: { id }, select: { authorId: true, name: true, author: { select: { slug: true } } } });
  if (!char) return NextResponse.json({ error: "Не найдено" }, { status: 404 });
  const canEdit = await canEditSection(char.authorId);
  if (!canEdit) return NextResponse.json({ error: "Нет прав" }, { status: 403 });
  await db.character.update({ where: { id }, data: { deletedAt: null } });
  const s = await getSession();
  await db.auditLog.create({ data: { actor: s?.role === "admin" ? "admin" : `author:${char.author.slug}`, action: "restore_character", target: char.name, detail: id } });
  return NextResponse.json({ ok: true });
}

export async function DELETE(_req: NextRequest, ctx: { params: Promise<{ id: string }> }) {
  const { id } = await ctx.params;
  const char = await db.character.findUnique({ where: { id }, select: { authorId: true, name: true, author: { select: { slug: true } } } });
  if (!char) return NextResponse.json({ error: "Не найдено" }, { status: 404 });
  const canEdit = await canEditSection(char.authorId);
  if (!canEdit) return NextResponse.json({ error: "Нет прав" }, { status: 403 });
  await db.character.delete({ where: { id } });
  const s = await getSession();
  await db.auditLog.create({ data: { actor: s?.role === "admin" ? "admin" : `author:${char.author.slug}`, action: "force_delete_character", target: char.name, detail: id } });
  return NextResponse.json({ ok: true });
}
