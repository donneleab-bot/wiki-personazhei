import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { canPublishOrConfigure } from "@/lib/auth";

export async function PUT(req: NextRequest, ctx: { params: Promise<{ slug: string }> }) {
  const { slug } = await ctx.params;
  const author = await db.author.findUnique({ where: { slug }, select: { id: true } });
  if (!author) return NextResponse.json({ error: "Раздел не найден" }, { status: 404 });
  const can = await canPublishOrConfigure(author.id);
  if (!can) return NextResponse.json({ error: "Только автор или админ может менять тему" }, { status: 403 });
  const body = await req.json();
  const allowed = ["accent", "bgMode", "bgColor", "headingFont", "bodyFont", "cardLayout", "cardSize", "cardRadius"];
  const data: Record<string, unknown> = {};
  for (const k of allowed) { if (body[k] !== undefined) data[k] = body[k]; }
  if (typeof data.cardRadius === "string") data.cardRadius = parseInt(data.cardRadius, 10);
  await db.sectionTheme.updateMany({ where: { authorId: author.id }, data });
  return NextResponse.json({ ok: true });
}
