import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getSession } from "@/lib/auth";
import { generateAuthorCode, generateCoauthorCode } from "@/lib/codes";

async function requireAdmin() {
  const s = await getSession();
  if (!s || s.role !== "admin") return null;
  return s;
}

export async function GET() {
  const s = await requireAdmin();
  if (!s) return NextResponse.json({ error: "Доступ только для супер-админа" }, { status: 403 });
  const sections = await db.author.findMany({
    orderBy: { createdAt: "desc" },
    select: { id: true, slug: true, nickname: true, bio: true, code: true, coauthorCode: true, blocked: true, createdAt: true, _count: { select: { characters: { where: { deletedAt: null } } } } },
  });
  return NextResponse.json({ sections: sections.map((s) => ({ ...s, _count: undefined, characterCount: s._count.characters })) });
}

export async function PATCH(req: NextRequest) {
  const s = await requireAdmin();
  if (!s) return NextResponse.json({ error: "Доступ только для супер-админа" }, { status: 403 });
  const body = await req.json();
  const { id, action } = body as { id: string; action: "regenerate" | "block" | "unblock" | "delete" | "coauthor" };
  if (!id || !action) return NextResponse.json({ error: "id и action обязательны" }, { status: 400 });
  const author = await db.author.findUnique({ where: { id }, select: { id: true, slug: true, nickname: true } });
  if (!author) return NextResponse.json({ error: "Раздел не найден" }, { status: 404 });
  if (action === "regenerate") {
    const code = generateAuthorCode();
    await db.author.update({ where: { id }, data: { code } });
    await db.auditLog.create({ data: { actor: "admin", action: "regenerate_code", target: author.nickname, detail: author.id } });
    return NextResponse.json({ ok: true, code });
  }
  if (action === "coauthor") {
    const code = generateCoauthorCode();
    await db.author.update({ where: { id }, data: { coauthorCode: code } });
    await db.auditLog.create({ data: { actor: "admin", action: "regenerate_coauthor_code", target: author.nickname, detail: author.id } });
    return NextResponse.json({ ok: true, code });
  }
  if (action === "block") {
    await db.author.update({ where: { id }, data: { blocked: true } });
    await db.auditLog.create({ data: { actor: "admin", action: "block_section", target: author.nickname, detail: author.id } });
    return NextResponse.json({ ok: true });
  }
  if (action === "unblock") {
    await db.author.update({ where: { id }, data: { blocked: false } });
    await db.auditLog.create({ data: { actor: "admin", action: "unblock_section", target: author.nickname, detail: author.id } });
    return NextResponse.json({ ok: true });
  }
  if (action === "delete") {
    await db.author.delete({ where: { id } });
    await db.auditLog.create({ data: { actor: "admin", action: "delete_section", target: author.nickname, detail: author.id } });
    return NextResponse.json({ ok: true });
  }
  return NextResponse.json({ error: "Неизвестное действие" }, { status: 400 });
}
