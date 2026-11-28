import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { canEditSection } from "@/lib/auth";
import { buildDocx } from "@/lib/export-docx";
import { docxBufferToPdf } from "@/lib/export-pdf";
import type { Block, BlockData, InfoboxFieldData } from "@/lib/types";

export async function GET(_req: NextRequest, ctx: { params: Promise<{ id: string }> }) {
  const { id } = await ctx.params;
  const char = await db.character.findUnique({
    where: { id },
    include: { blocks: { orderBy: { sortIndex: "asc" } }, infoboxFields: { orderBy: { sortIndex: "asc" } }, author: { select: { id: true, nickname: true, header: true } } },
  });
  if (!char) return NextResponse.json({ error: "Не найдено" }, { status: 404 });
  const canEdit = await canEditSection(char.authorId);
  if (!canEdit && char.status !== "published") return NextResponse.json({ error: "Нет доступа" }, { status: 403 });
  const blocks: Block[] = char.blocks.map((b) => ({ id: b.id, type: b.type as Block["type"], data: JSON.parse(b.dataJson) as BlockData }));
  const infobox: InfoboxFieldData[] = char.infoboxFields.map((f) => ({ id: f.id, label: f.label, fieldType: f.fieldType as InfoboxFieldData["fieldType"], value: f.value ?? undefined, numValue: f.numValue ?? undefined, isSpoiler: f.isSpoiler, group: f.group ?? undefined }));
  const docxBuffer = await buildDocx({ name: char.name, excerpt: char.excerpt ?? undefined, infobox, blocks, authorName: char.author.nickname, sectionTitle: char.author.header?.title });
  try {
    const pdfBuffer = await docxBufferToPdf(docxBuffer);
    const asciiSlug = char.slug.replace(/[^a-zA-Z0-9\-_]/g, "") || "character";
    const utf8Name = encodeURIComponent(char.name);
    return new NextResponse(new Uint8Array(pdfBuffer), { headers: { "Content-Type": "application/pdf", "Content-Disposition": `attachment; filename="${asciiSlug}.pdf"; filename*=UTF-8''${utf8Name}.pdf` } });
  } catch (e) {
    return NextResponse.json({ error: `Не удалось сгенерировать PDF: ${(e as Error).message}` }, { status: 500 });
  }
}
