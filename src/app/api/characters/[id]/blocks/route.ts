import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { canEditSection } from "@/lib/auth";
import type { Block, BlockData } from "@/lib/types";

export async function GET(_req: NextRequest, ctx: { params: Promise<{ id: string }> }) {
  const { id } = await ctx.params;
  const char = await db.character.findUnique({ where: { id }, select: { authorId: true } });
  if (!char) return NextResponse.json({ error: "Не найдено" }, { status: 404 });
  const blocks = await db.characterBlock.findMany({ where: { characterId: id }, orderBy: { sortIndex: "asc" } });
  return NextResponse.json({ blocks: blocks.map((b) => ({ id: b.id, type: b.type, data: JSON.parse(b.dataJson) as BlockData, sortIndex: b.sortIndex })) });
}

export async function PUT(req: NextRequest, ctx: { params: Promise<{ id: string }> }) {
  const { id } = await ctx.params;
  const char = await db.character.findUnique({ where: { id }, select: { authorId: true, author: { select: { slug: true } } } });
  if (!char) return NextResponse.json({ error: "Не найдено" }, { status: 404 });
  const canEdit = await canEditSection(char.authorId);
  if (!canEdit) return NextResponse.json({ error: "Нет прав" }, { status: 403 });
  const body = (await req.json()) as { blocks: Block[] };
  const incoming = Array.isArray(body.blocks) ? body.blocks : [];
  const prev = await db.characterBlock.findMany({ where: { characterId: id }, orderBy: { sortIndex: "asc" } });
  if (prev.length > 0) {
    const prevInfobox = await db.infoboxField.findMany({ where: { characterId: id }, orderBy: { sortIndex: "asc" } });
    const prevSnap = prev.map((b) => ({ id: b.id, type: b.type, data: JSON.parse(b.dataJson) }));
    const infoSnap = prevInfobox.map((f) => ({ id: f.id, label: f.label, fieldType: f.fieldType, value: f.value, numValue: f.numValue, isSpoiler: f.isSpoiler, group: f.group }));
    const count = await db.versionHistory.count({ where: { characterId: id } });
    if (count >= 20) { const oldest = await db.versionHistory.findMany({ where: { characterId: id }, orderBy: { createdAt: "asc" }, take: count - 19 }); await db.versionHistory.deleteMany({ where: { id: { in: oldest.map((v) => v.id) } } }); }
    await db.versionHistory.create({ data: { characterId: id, blocksJson: JSON.stringify(prevSnap), infoboxJson: JSON.stringify(infoSnap) } });
  }
  await db.characterBlock.deleteMany({ where: { characterId: id } });
  for (let i = 0; i < incoming.length; i++) { const b = incoming[i]; await db.characterBlock.create({ data: { characterId: id, type: b.type, dataJson: JSON.stringify(b.data ?? {}), sortIndex: i } }); }
  return NextResponse.json({ ok: true });
}

export async function POST(req: NextRequest, ctx: { params: Promise<{ id: string }> }) {
  return PUT(req, ctx);
}
