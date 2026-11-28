import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { canEditSection } from "@/lib/auth";
import { slugify } from "@/lib/codes";

export async function POST(req: NextRequest, ctx: { params: Promise<{ slug: string }> }) {
  const { slug } = await ctx.params;
  const author = await db.author.findUnique({ where: { slug } });
  if (!author) return NextResponse.json({ error: "Раздел не найден" }, { status: 404 });
  const canEdit = await canEditSection(author.id);
  if (!canEdit) return NextResponse.json({ error: "Нет прав на редактирование" }, { status: 403 });
  const body = await req.json();
  const name = String(body.name ?? "").trim();
  if (name.length < 1) return NextResponse.json({ error: "Имя обязательно" }, { status: 400 });
  const type = String(body.type ?? "character");
  const slugChar = body.slug ? slugify(String(body.slug)) : slugify(name);
  const existing = await db.character.findFirst({ where: { authorId: author.id, slug: slugChar } });
  const finalSlug = existing ? `${slugChar}-${Math.random().toString(36).slice(2, 6)}` : slugChar;
  const session = await import("@/lib/auth").then((m) => m.getSession());
  const s = await session;
  const status = s?.role === "coauthor" ? "draft" : String(body.status ?? "draft");
  const character = await db.character.create({ data: { authorId: author.id, slug: finalSlug, name, type, status, excerpt: body.excerpt ? String(body.excerpt) : null } });
  await db.characterBlock.create({ data: { characterId: character.id, type: "h1", dataJson: JSON.stringify({ text: name, align: "left" }), sortIndex: 0 } });
  await db.auditLog.create({ data: { actor: s?.role === "admin" ? "admin" : `author:${slug}`, action: "create_character", target: name, detail: character.id } });
  return NextResponse.json({ ok: true, id: character.id, slug: finalSlug });
}

export async function GET(req: NextRequest, ctx: { params: Promise<{ slug: string }> }) {
  const { slug } = await ctx.params;
  const author = await db.author.findUnique({ where: { slug } });
  if (!author) return NextResponse.json({ error: "Раздел не найден" }, { status: 404 });
  const canEdit = await canEditSection(author.id);
  const url = new URL(req.url);
  const search = url.searchParams.get("q")?.toLowerCase();
  const tag = url.searchParams.get("tag");
  const type = url.searchParams.get("type");
  const status = url.searchParams.get("status");
  const where: { authorId: string; deletedAt: null; status?: string; type?: string; hidden?: boolean; name?: { contains: string } } = { authorId: author.id, deletedAt: null };
  if (!canEdit) { where.status = "published"; where.hidden = false; } else if (status) { where.status = status; }
  if (type) where.type = type;
  if (search) where.name = { contains: search };
  let characters = await db.character.findMany({ where, orderBy: { sortIndex: "asc" }, select: { id: true, slug: true, name: true, type: true, excerpt: true, pageAccent: true, status: true, hidden: true, sortIndex: true, tags: { select: { name: true, color: true } } } });
  if (tag) characters = characters.filter((c) => c.tags.some((t) => t.name === tag));
  return NextResponse.json({ characters, canEdit });
}
