import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { canEditSection, canPublishOrConfigure, getSession } from "@/lib/auth";

export async function POST(req: NextRequest, ctx: { params: Promise<{ id: string }> }) {
  const { id } = await ctx.params;
  const char = await db.character.findUnique({ where: { id }, select: { authorId: true, name: true, author: { select: { slug: true } } } });
  if (!char) return NextResponse.json({ error: "Не найдено" }, { status: 404 });
  const canEdit = await canEditSection(char.authorId);
  if (!canEdit) return NextResponse.json({ error: "Нет прав" }, { status: 403 });
  const { status } = await req.json();
  const allowed = ["draft", "review", "published", "archived"];
  if (!allowed.includes(status)) return NextResponse.json({ error: "Недопустимый статус" }, { status: 400 });
  if (status === "published") {
    const canPub = await canPublishOrConfigure(char.authorId);
    if (!canPub) return NextResponse.json({ error: "Соавтор не может публиковать" }, { status: 403 });
  }
  await db.character.update({ where: { id }, data: { status } });
  const s = await getSession();
  await db.auditLog.create({ data: { actor: s?.role === "admin" ? "admin" : `author:${char.author.slug}`, action: `status_${status}`, target: char.name, detail: id } });
  return NextResponse.json({ ok: true });
}
