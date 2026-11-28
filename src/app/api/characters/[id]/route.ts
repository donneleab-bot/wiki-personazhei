import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { canEditSection, getSession } from "@/lib/auth";
import { slugify } from "@/lib/codes";

export async function GET(_req: NextRequest, ctx: { params: Promise<{ id: string }> }) {
  const { id } = await ctx.params;
  const char = await db.character.findUnique({ where: { id }, include: { blocks: { orderBy: { sortIndex: "asc" } }, infoboxFields: { orderBy: { sortIndex: "asc" } }, tags: true, author: { select: { id: true, slug: true, nickname: true, avatar: true } } } });
  if (!char) return NextResponse.json({ error: "Не найдено" }, { status: 404 });
  if (char.deletedAt) return NextResponse.json({ error: "Удалено" }, { status: 410 });
  const canEdit = await canEditSection(char.authorId);
  if (!canEdit && char.status !== "published") return NextResponse.json({ error: "Нет доступа" }, { status: 403 });
  if (!canEdit && char.hidden) return NextResponse.json({ error: "Нет доступа" }, { status: 403 });
  return NextResponse.json({ character: { ...char, blocks: char.blocks.map((b) => ({ ...b, data: JSON.parse(b.dataJson) })), infobox: char.infoboxFields }, canEdit });
}

export async function PATCH(req: NextRequest, ctx: { params: Promise<{ id: string }> }) {
  const { id } = await ctx.params;
  const char = await db.character.findUnique({ where: { id }, select: { authorId: true, name: true, slug: true } });
  if (!char) return NextResponse.json({ error: "Не найдено" }, { status: 404 });
  const canEdit = await canEditSection(char.authorId);
  if (!canEdit) return NextResponse.json({ error: "Нет прав" }, { status: 403 });
  const body = await req.json();
  const data: { name?: string; slug?: string; type?: string; excerpt?: string | null; pageBg?: string | null; pageAccent?: string | null; pageWidth?: string; hidden?: boolean; sortIndex?: number } = {};
  if (typeof body.name === "string") data.name = body.name;
  if (typeof body.slug === "string") { const newSlug = slugify(body.slug); const dup = await db.character.findFirst({ where: { authorId: char.authorId, slug: newSlug, NOT: { id } } }); if (dup) return NextResponse.json({ error: "slug занят" }, { status: 400 }); data.slug = newSlug; }
  if (typeof body.type === "string") data.type = body.type;
  if (body.excerpt !== undefined) data.excerpt = body.excerpt;
  if (body.pageBg !== undefined) data.pageBg = body.pageBg;
  if (body.pageAccent !== undefined) data.pageAccent = body.pageAccent;
  if (typeof body.pageWidth === "string") data.pageWidth = body.pageWidth;
  if (typeof body.hidden === "boolean") data.hidden = body.hidden;
  if (typeof body.sortIndex === "number") data.sortIndex = body.sortIndex;
  await db.character.update({ where: { id }, data });
  return NextResponse.json({ ok: true });
}

export async function DELETE(_req: NextRequest, ctx: { params: Promise<{ id: string }> }) {
  const { id } = await ctx.params;
  const char = await db.character.findUnique({ where: { id }, select: { authorId: true, name: true, author: { select: { slug: true } } } });
  if (!char) return NextResponse.json({ error: "Не найдено" }, { status: 404 });
  const canEdit = await canEditSection(char.authorId);
  if (!canEdit) return NextResponse.json({ error: "Нет прав" }, { status: 403 });
  await db.character.update({ where: { id }, data: { deletedAt: new Date() } });
  const s = await getSession();
  await db.auditLog.create({ data: { actor: s?.role === "admin" ? "admin" : `author:${char.author.slug}`, action: "delete_character", target: char.name, detail: id } });
  return NextResponse.json({ ok: true });
}
