import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { canEditSection } from "@/lib/auth";
import { importSectionBackup } from "@/lib/export-json";
import type { SectionBackup } from "@/lib/types";

export async function POST(req: NextRequest, ctx: { params: Promise<{ slug: string }> }) {
  const { slug } = await ctx.params;
  const author = await db.author.findUnique({ where: { slug }, select: { id: true } });
  if (!author) return NextResponse.json({ error: "Раздел не найден" }, { status: 404 });
  const can = await canEditSection(author.id);
  if (!can) return NextResponse.json({ error: "Нет прав" }, { status: 403 });
  const body = await req.json();
  const backup = body.backup as SectionBackup;
  const mode = body.mode === "overwrite" ? "overwrite" : "copy";
  if (!backup || !Array.isArray(backup.characters)) return NextResponse.json({ error: "Некорректный формат бэкапа" }, { status: 400 });
  const result = await importSectionBackup(author.id, backup, mode);
  return NextResponse.json(result);
}
