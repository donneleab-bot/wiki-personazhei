import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import type { BlockData } from "@/lib/types";

export async function GET(_req: Request, ctx: { params: Promise<{ id: string }> }) {
  const { id } = await ctx.params;
  const char = await db.character.findUnique({ where: { id }, select: { id: true, name: true, authorId: true, slug: true } });
  if (!char) return NextResponse.json({ error: "Не найдено" }, { status: 404 });
  const siblings = await db.character.findMany({ where: { authorId: char.authorId, deletedAt: null, id: { not: char.id }, status: "published" }, select: { id: true, name: true, slug: true, type: true, blocks: true } });
  const query = char.name.toLowerCase();
  const minLen = Math.max(3, char.name.trim().length);
  if (query.length < minLen) return NextResponse.json({ backlinks: [] });
  const backlinks: { id: string; name: string; slug: string; type: string; count: number }[] = [];
  for (const sib of siblings) {
    let count = 0;
    for (const b of sib.blocks) { const data = JSON.parse(b.dataJson) as BlockData; count += countMatches(extractText(data), query); }
    if (count > 0) backlinks.push({ id: sib.id, name: sib.name, slug: sib.slug, type: sib.type, count });
  }
  return NextResponse.json({ backlinks, characterName: char.name });
}

function extractText(d: BlockData): string {
  let out = "";
  if (typeof d.text === "string") out += d.text + " ";
  else if (Array.isArray(d.text)) out += d.text.map((s) => s.text ?? "").join(" ") + " ";
  if (d.summary) out += d.summary + " ";
  if (d.caption) out += d.caption + " ";
  if (d.items) out += d.items.join(" ") + " ";
  if (d.headers) out += d.headers.join(" ") + " ";
  if (d.rows) out += d.rows.flat().join(" ") + " ";
  if (d.content) for (const c of d.content) out += extractText(c) + " ";
  if (d.columns) for (const col of d.columns) for (const c of col) out += extractText(c) + " ";
  if (d.embedUrl) out += d.embedUrl + " ";
  if (d.images) out += d.images.map((i) => i.caption ?? "").join(" ") + " ";
  return out;
}

function countMatches(haystack: string, needle: string): number {
  if (!needle) return 0;
  const h = haystack.toLowerCase();
  const n = needle.toLowerCase();
  let count = 0; let idx = 0;
  while ((idx = h.indexOf(n, idx)) !== -1) { count++; idx += n.length; }
  return count;
}
