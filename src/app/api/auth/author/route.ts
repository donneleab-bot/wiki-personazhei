import { NextRequest, NextResponse } from "next/server";
import { loginAsAuthor } from "@/lib/auth";

export async function POST(req: NextRequest) {
  const { code } = await req.json();
  if (!code) return NextResponse.json({ error: "Код обязателен" }, { status: 400 });
  const ok = await loginAsAuthor(String(code));
  if (!ok) return NextResponse.json({ error: "Неверный код или раздел заблокирован" }, { status: 401 });
  return NextResponse.json({ ok: true });
}
