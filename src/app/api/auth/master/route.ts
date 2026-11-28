import { NextRequest, NextResponse } from "next/server";
import { loginAsMaster } from "@/lib/auth";

export async function POST(req: NextRequest) {
  const { code } = await req.json();
  if (!code) return NextResponse.json({ error: "Код обязателен" }, { status: 400 });
  const ok = await loginAsMaster(String(code));
  if (!ok) return NextResponse.json({ error: "Неверный мастер-код" }, { status: 401 });
  return NextResponse.json({ ok: true, role: "admin" });
}
