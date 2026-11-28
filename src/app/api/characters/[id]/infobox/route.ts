import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { canEditSection } from "@/lib/auth";
import type { InfoboxFieldData } from "@/lib/types";

export async function GET(_req: NextRequest, ctx: { params: Promise<{ id: string }> }) {
  const { id } = await ctx.params;
  const fields = await db.infoboxField.findMany({ where: { characterId: id }, orderBy: { sortIndex: "asc" } });
  return NextResponse.json({ fields: fields.map((f) => ({ id: f.id, label: f.label, fieldType: f.fieldType, value: f.value, numValue: f.numValue, isSpoiler: f.isSpoiler, group: f.group } as InfoboxFieldData)) });
}

export async function PUT(req: NextRequest, ctx: { params: Promise<{ id: string }> }) {
  const { id } = await ctx.params;
  const char = await db.character.findUnique({ where: { id }, select: { authorId: true } });
  if (!char) return NextResponse.json({ error: "Не найдено" }, { status: 404 });
  const canEdit = await canEditSection(char.authorId);
  if (!canEdit) return NextResponse.json({ error: "Нет прав" }, { status: 403 });
  const body = (await req.json()) as { fields: InfoboxFieldData[] };
  const fields = Array.isArray(body.fields) ? body.fields : [];
  await db.infoboxField.deleteMany({ where: { characterId: id } });
  for (let i = 0; i < fields.length; i++) {
    const f = fields[i];
    await db.infoboxField.create({ data: { characterId: id, label: f.label, fieldType: f.fieldType ?? "text", value: f.value, numValue: f.numValue, isSpoiler: f.isSpoiler ?? false, sortIndex: i, group: f.group } });
  }
  return NextResponse.json({ ok: true });
}
