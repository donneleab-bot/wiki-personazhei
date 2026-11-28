import { NextResponse } from "next/server";
import { db } from "@/lib/db";

export async function GET() {
  const authors = await db.author.findMany({
    where: { blocked: false },
    orderBy: { createdAt: "asc" },
    select: { id: true, slug: true, nickname: true, avatar: true, bio: true, createdAt: true, _count: { select: { characters: { where: { status: "published", deletedAt: null } } } } },
  });
  return NextResponse.json({ authors: authors.map((a) => ({ ...a, characterCount: a._count.characters, _count: undefined })) });
}
