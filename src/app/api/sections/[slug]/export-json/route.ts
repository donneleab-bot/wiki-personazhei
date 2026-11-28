import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { canEditSection } from "@/lib/auth";
import { buildSectionBackup } from "@/lib/export-json";

export async function GET(_req: NextRequest, ctx: { params: Promise<{ slug: string }> }) {
  const { slug } = await ctx.params;
  const author = await db.author.findUnique({ where: { slug }, select: { id: true, nickname: true } });
  if (!author) return NextResponse.json({ error: "Раздел не найден" }, { status: 404 });
  const can = await canEditSection(author.id);
  if (!can) return NextResponse.json({ error: "Нет прав" }, { status: 403 });
  const backup = await buildSectionBackup(author.id);
  const json = JSON.stringify(backup, null, 2);
  const asciiSlug = author.slug.replace(/[^a-zA-Z0-9\-_]/g, "") || "section";
  const utf8Name = encodeURIComponent(author.nickname);
  return new NextResponse(json, { headers: { "Content-Type": "application/json", "Content-Disposition": `attachment; filename="${asciiSlug}-backup.json"; filename*=UTF-8''${utf8Name}-backup.json` } });
}
