import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { canEditSection } from "@/lib/auth";

export async function GET(_req: NextRequest, ctx: { params: Promise<{ slug: string }> }) {
  const { slug } = await ctx.params;
  const author = await db.author.findUnique({
    where: { slug },
    include: { theme: true, header: true, tags: true, characters: { where: { deletedAt: null, OR: [{ status: "published" }, { status: "review" }] }, orderBy: { sortIndex: "asc" }, select: { id: true, slug: true, name: true, type: true, excerpt: true, pageAccent: true, status: true, hidden: true, tags: { select: { name: true, color: true } } } } },
  });
  if (!author) return NextResponse.json({ error: "Раздел не найден" }, { status: 404 });
  const canEdit = await canEditSection(author.id);
  let characters = author.characters;
  if (canEdit) {
    const all = await db.character.findMany({ where: { authorId: author.id, deletedAt: null }, orderBy: { sortIndex: "asc" }, select: { id: true, slug: true, name: true, type: true, excerpt: true, pageAccent: true, status: true, hidden: true, sortIndex: true, tags: { select: { name: true, color: true } } } });
    characters = all;
  } else { characters = characters.filter((c) => !c.hidden); }
  return NextResponse.json({ author: { id: author.id, slug: author.slug, nickname: author.nickname, avatar: author.avatar, bio: author.bio, blocked: author.blocked }, theme: author.theme, header: author.header, tags: author.tags, characters, canEdit });
}
