import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { canEditSection, getSession } from "@/lib/auth";

export async function PATCH(req: NextRequest, ctx: { params: Promise<{ slug: string }> }) {
  const { slug } = await ctx.params;
  const author = await db.author.findUnique({ where: { slug }, select: { id: true } });
  if (!author) return NextResponse.json({ error: "Раздел не найден" }, { status: 404 });
  const can = await canEditSection(author.id);
  if (!can) return NextResponse.json({ error: "Нет прав" }, { status: 403 });
  const body = await req.json();
  const { ids, action } = body as { ids: string[]; action: "delete" | "unpublish" | "archive" | "restore" };
  if (!Array.isArray(ids) || ids.length === 0) return NextResponse.json({ error: "ids обязателен" }, { status: 400 });
  const s = await getSession();
  const actor = s?.role === "admin" ? "admin" : `author:${slug}`;
  if (action === "delete") {
    await db.character.updateMany({ where: { id: { in: ids }, authorId: author.id }, data: { deletedAt: new Date() } });
    await db.auditLog.create({ data: { actor, action: "bulk_delete", detail: JSON.stringify(ids) } });
  } else if (action === "unpublish") {
    await db.character.updateMany({ where: { id: { in: ids }, authorId: author.id }, data: { status: "draft" } });
  } else if (action === "archive") {
    await db.character.updateMany({ where: { id: { in: ids }, authorId: author.id }, data: { status: "archived" } });
  } else if (action === "restore") {
    await db.character.updateMany({ where: { id: { in: ids }, authorId: author.id }, data: { deletedAt: null } });
  } else { return NextResponse.json({ error: "Неизвестное действие" }, { status: 400 }); }
  return NextResponse.json({ ok: true });
}

export async function PUT(req: NextRequest, ctx: { params: Promise<{ slug: string }> }) {
  const { slug } = await ctx.params;
  const author = await db.author.findUnique({ where: { slug }, select: { id: true } });
  if (!author) return NextResponse.json({ error: "Раздел не найден" }, { status: 404 });
  const can = await canEditSection(author.id);
  if (!can) return NextResponse.json({ error: "Нет прав" }, { status: 403 });
  const body = (await req.json()) as { order: { id: string; sortIndex: number }[] };
  for (const item of body.order ?? []) { await db.character.update({ where: { id: item.id }, data: { sortIndex: item.sortIndex } }); }
  return NextResponse.json({ ok: true });
}
