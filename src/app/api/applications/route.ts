import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getSession } from "@/lib/auth";

export async function GET() {
  const session = await getSession();
  if (!session || session.role !== "admin") return NextResponse.json({ error: "Доступ только для супер-админа" }, { status: 403 });
  const apps = await db.application.findMany({ orderBy: { createdAt: "desc" } });
  return NextResponse.json({ applications: apps });
}

export async function POST(req: NextRequest) {
  const body = await req.json();
  const nickname = String(body.nickname ?? "").trim();
  if (nickname.length < 2 || nickname.length > 40) return NextResponse.json({ error: "Никнейм должен быть 2-40 символов" }, { status: 400 });
  const contact = String(body.contact ?? "").trim() || null;
  const comment = String(body.comment ?? "").trim() || null;
  const avatar = body.avatar ? String(body.avatar) : null;
  const app = await db.application.create({ data: { nickname, avatar, contact, comment, status: "pending" } });
  return NextResponse.json({ ok: true, id: app.id });
}

export async function PATCH(req: NextRequest) {
  const session = await getSession();
  if (!session || session.role !== "admin") return NextResponse.json({ error: "Доступ только для супер-админа" }, { status: 403 });
  const body = await req.json();
  const { id, action } = body as { id: string; action: "approve" | "reject" };
  if (!id || !action) return NextResponse.json({ error: "id и action обязательны" }, { status: 400 });
  const app = await db.application.findUnique({ where: { id } });
  if (!app) return NextResponse.json({ error: "Заявка не найдена" }, { status: 404 });
  if (action === "reject") {
    await db.application.update({ where: { id }, data: { status: "rejected" } });
    await db.auditLog.create({ data: { actor: "admin", action: "reject_application", target: app.nickname, detail: app.id } });
    return NextResponse.json({ ok: true });
  }
  const { generateAuthorCode, slugify } = await import("@/lib/codes");
  let slug = slugify(app.nickname);
  const existing = await db.author.findUnique({ where: { slug } });
  if (existing) slug = `${slug}-${Math.random().toString(36).slice(2, 6)}`;
  const code = generateAuthorCode();
  const author = await db.author.create({ data: { slug, nickname: app.nickname, avatar: app.avatar, bio: app.comment, code } });
  await db.sectionTheme.create({ data: { authorId: author.id, accent: "#2d2d2d", bgMode: "light", bgColor: "#fafafa", headingFont: "Inter", bodyFont: "Inter", cardLayout: "grid", cardSize: "md", cardRadius: 12 } });
  await db.sectionHeader.create({ data: { authorId: author.id, bannerType: "color", bannerValue: "#fafafa", title: app.nickname, titleFont: "Inter", titleSize: 36, titleColor: "#111111" } });
  await db.application.update({ where: { id }, data: { status: "approved", authorCode: code } });
  await db.auditLog.create({ data: { actor: "admin", action: "approve_application", target: app.nickname, detail: JSON.stringify({ authorId: author.id, slug, code }) } });
  return NextResponse.json({ ok: true, authorId: author.id, slug, code });
}
