import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { canEditSection } from "@/lib/auth";

export async function GET(_req: NextRequest, ctx: { params: Promise<{ id: string }> }) {
  const { id } = await ctx.params;
  const char = await db.character.findUnique({ where: { id }, select: { authorId: true } });
  if (!char) return NextResponse.json({ error: "Не найдено" }, { status: 404 });
  const canEdit = await canEditSection(char.authorId);
  if (!canEdit) return NextResponse.json({ error: "Нет прав" }, { status: 403 });
  const versions = await db.versionHistory.findMany({ where: { characterId: id }, orderBy: { createdAt: "desc" }, take: 20 });
  return NextResponse.json({ versions: versions.map((v) => ({ id: v.id, createdAt: v.createdAt, blocks: JSON.parse(v.blocksJson), infobox: JSON.parse(v.infoboxJson), note: v.note })) });
}

export async function POST(req: NextRequest, ctx: { params: Promise<{ id: string }> }) {
  const { id } = await ctx.params;
  const char = await db.character.findUnique({ where: { id }, select: { authorId: true } });
  if (!char) return NextResponse.json({ error: "Не найдено" }, { status: 404 });
  const canEdit = await canEditSection(char.authorId);
  if (!canEdit) return NextResponse.json({ error: "Нет прав" }, { status: 403 });
  const { versionId } = await req.json();
  const ver = await db.versionHistory.findUnique({ where: { id: versionId } });
  if (!ver || ver.characterId !== id) return NextResponse.json({ error: "Версия не найдена" }, { status: 404 });
  const blocks = JSON.parse(ver.blocksJson) as { id: string; type: string; data: unknown }[];
  const infobox = JSON.parse(ver.infoboxJson) as { label: string; fieldType: string; value?: string; numValue?: number; isSpoiler?: boolean; group?: string }[];
  await db.characterBlock.deleteMany({ where: { characterId: id } });
  for (let i = 0; i < blocks.length; i++) { const b = blocks[i]; await db.characterBlock.create({ data: { characterId: id, type: b.type, dataJson: JSON.stringify(b.data ?? {}), sortIndex: i } }); }
  await db.infoboxField.deleteMany({ where: { characterId: id } });
  for (let i = 0; i < infobox.length; i++) { const f = infobox[i]; await db.infoboxField.create({ data: { characterId: id, label: f.label, fieldType: f.fieldType, value: f.value, numValue: f.numValue, isSpoiler: f.isSpoiler ?? false, sortIndex: i, group: f.group } }); }
  return NextResponse.json({ ok: true });
}
