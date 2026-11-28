// Экспорт/импорт JSON-бэкапов.
import { db } from "@/lib/db";
import type { Block, BlockData, InfoboxFieldData, SectionBackup } from "@/lib/types";

export async function buildSectionBackup(authorId: string): Promise<SectionBackup> {
  const author = await db.author.findUnique({
    where: { id: authorId },
    include: { theme: true, header: true, tags: true, characters: { where: { deletedAt: null }, include: { blocks: { orderBy: { sortIndex: "asc" } }, infoboxFields: { orderBy: { sortIndex: "asc" } }, tags: true } } },
  });
  if (!author) throw new Error("Автор не найден");
  return {
    author: { nickname: author.nickname, slug: author.slug, bio: author.bio ?? undefined, avatar: author.avatar ?? undefined },
    theme: author.theme, header: author.header,
    tags: author.tags.map((t) => ({ name: t.name, color: t.color })),
    characters: author.characters.map((c) => ({
      name: c.name, slug: c.slug, type: c.type, status: c.status, excerpt: c.excerpt ?? undefined,
      pageBg: c.pageBg ?? undefined, pageAccent: c.pageAccent ?? undefined, pageWidth: c.pageWidth,
      blocks: c.blocks.map((b) => ({ id: b.id, type: b.type as Block["type"], data: JSON.parse(b.dataJson) as BlockData })),
      infobox: c.infoboxFields.map((f) => ({ id: f.id, label: f.label, fieldType: f.fieldType as InfoboxFieldData["fieldType"], value: f.value ?? undefined, numValue: f.numValue ?? undefined, isSpoiler: f.isSpoiler, group: f.group ?? undefined })),
      tags: c.tags.map((t) => t.name),
    })),
    exportedAt: new Date().toISOString(), version: 1,
  };
}

export interface ImportResult { ok: boolean; created: number; skipped: number; errors: string[] }

export async function importSectionBackup(authorId: string, backup: SectionBackup, mode: "overwrite" | "copy"): Promise<ImportResult> {
  const errors: string[] = [];
  let created = 0; let skipped = 0;
  const existing = await db.character.findMany({ where: { authorId }, select: { slug: true } });
  const existingSlugs = new Set(existing.map((c) => c.slug));
  for (const c of backup.characters) {
    let slug = c.slug;
    if (existingSlugs.has(slug)) {
      if (mode === "copy") slug = `${c.slug}-import-${Date.now().toString(36)}`;
      else await db.character.deleteMany({ where: { authorId, slug } });
    }
    try {
      const ch = await db.character.create({ data: { authorId, slug, name: c.name, type: c.type, status: c.status, excerpt: c.excerpt, pageBg: c.pageBg, pageAccent: c.pageAccent, pageWidth: c.pageWidth } });
      let si = 0;
      for (const b of c.blocks) await db.characterBlock.create({ data: { characterId: ch.id, type: b.type, dataJson: JSON.stringify(b.data), sortIndex: si++ } });
      si = 0;
      for (const f of c.infobox) await db.infoboxField.create({ data: { characterId: ch.id, label: f.label, fieldType: f.fieldType, value: f.value, numValue: f.numValue, isSpoiler: f.isSpoiler ?? false, sortIndex: si++, group: f.group } });
      for (const tn of c.tags) { let tag = await db.tag.findFirst({ where: { authorId, name: tn } }); if (!tag) tag = await db.tag.create({ data: { authorId, name: tn, color: "#888888" } }); await db.character.update({ where: { id: ch.id }, data: { tags: { connect: { id: tag.id } } } }); }
      created++;
    } catch (e) { errors.push(`"${c.name}": ${(e as Error).message}`); skipped++; }
  }
  return { ok: errors.length === 0, created, skipped, errors };
}
