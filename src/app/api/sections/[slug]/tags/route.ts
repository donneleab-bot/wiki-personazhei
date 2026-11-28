import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { canPublishOrConfigure } from "@/lib/auth";

export async function GET(_req: NextRequest, ctx: { params: Promise<{ slug: string }> }) {
  const { slug } = await ctx.params;
  const author = await db.author.findUnique({ where: { slug }, select: { id: true } });
  if (!author) return NextResponse.json({ error: "Раздел не найден" }, { status: 404 });
  const tags = await db.tag.findMany({ where: { authorId: author.id }, orderBy: { name: "asc" } });
  return NextResponse.json({ tags });
}

export async function POST(req: NextRequest, ctx: { params: Promise<{ slug: string }> }) {
  const { slug } = await ctx.params;
  const author = await db.author.findUnique({ where: { slug }, select: { id: true } });
  if (!author) return NextResponse.json({ error: "Раздел не найден" }, { status: 404 });
  const can = await canPublishOrConfigure(author.id);
  if (!can) return NextResponse.json({ error: "Только автор или админ" }, { status: 403 });
  const body = await req.json();
  const name = String(body.name ?? "").trim();
  if (!name) return NextResponse.json({ error: "Имя тега обязательно" }, { status: 400 });
  const color = String(body.color ?? "#888888");
  try {
    const tag = await db.tag.create({ data: { authorId: author.id, name, color } });
    return NextResponse.json({ ok: true, id: tag.id });
  } catch {
    return NextResponse.json({ error: "Тег с таким именем уже существует" }, { status: 400 });
  }
}

export async function DELETE(req: NextRequest, ctx: { params: Promise<{ slug: string }> }) {
  const { slug } = await ctx.params;
  const author = await db.author.findUnique({ where: { slug }, select: { id: true } });
  if (!author) return NextResponse.json({ error: "Раздел не найден" }, { status: 404 });
  const can = await canPublishOrConfigure(author.id);
  if (!can) return NextResponse.json({ error: "Только автор или админ" }, { status: 403 });
  const url = new URL(req.url);
  const name = url.searchParams.get("name");
  if (!name) return NextResponse.json({ error: "name обязателен" }, { status: 400 });
  await db.tag.deleteMany({ where: { authorId: author.id, name } });
  return NextResponse.json({ ok: true });
}
