import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { canPublishOrConfigure } from "@/lib/auth";

export async function PUT(req: NextRequest, ctx: { params: Promise<{ slug: string }> }) {
  const { slug } = await ctx.params;
  const author = await db.author.findUnique({ where: { slug }, select: { id: true } });
  if (!author) return NextResponse.json({ error: "Раздел не найден" }, { status: 404 });
  const can = await canPublishOrConfigure(author.id);
  if (!can) return NextResponse.json({ error: "Только автор или админ может менять шапку" }, { status: 403 });
  const body = await req.json();
  const data: Record<string, unknown> = {};
  const allowed = ["bannerType", "bannerValue", "logo", "title", "titleFont", "titleSize", "titleColor", "titleShadow", "subtitle"];
  for (const k of allowed) { if (body[k] !== undefined) data[k] = body[k]; }
  if (typeof body.navItems !== "undefined") data.navItemsJson = JSON.stringify(body.navItems);
  if (typeof body.socials !== "undefined") data.socialsJson = JSON.stringify(body.socials);
  if (typeof data.titleSize === "string") data.titleSize = parseInt(data.titleSize, 10);
  await db.sectionHeader.updateMany({ where: { authorId: author.id }, data });
  return NextResponse.json({ ok: true });
}
