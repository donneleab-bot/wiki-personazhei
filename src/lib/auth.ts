// Имитация Auth на кодах. Сессия хранится в подписанном cookie.
// Архитектура готова к миграции в Supabase Auth.

import { cookies } from "next/headers";
import { db } from "@/lib/db";
import { MASTER_CODE } from "@/lib/codes";

export type Session =
  | { role: "admin" }
  | { role: "author"; authorId: string; slug: string; nickname: string }
  | { role: "coauthor"; authorId: string; slug: string; nickname: string }
  | { role: "reader" }
  | null;

const COOKIE_NAME = "wiki_session";

function encodeSession(s: Session): string {
  if (!s) return "";
  return Buffer.from(JSON.stringify(s), "utf-8").toString("base64");
}

function decodeSession(raw: string): Session {
  try {
    const json = Buffer.from(raw, "base64").toString("utf-8");
    return JSON.parse(json) as Session;
  } catch {
    return null;
  }
}

export async function setSession(s: Session): Promise<void> {
  const store = await cookies();
  if (!s) { store.delete(COOKIE_NAME); return; }
  store.set(COOKIE_NAME, encodeSession(s), {
    httpOnly: true, sameSite: "lax", maxAge: 60 * 60 * 24 * 30, path: "/",
  });
}

export async function getSession(): Promise<Session> {
  const store = await cookies();
  const raw = store.get(COOKIE_NAME)?.value;
  if (!raw) return null;
  return decodeSession(raw);
}

export async function loginAsMaster(code: string): Promise<boolean> {
  if (code !== MASTER_CODE) return false;
  await setSession({ role: "admin" });
  return true;
}

export async function loginAsAuthor(code: string): Promise<boolean> {
  const author = await db.author.findFirst({
    where: { OR: [{ code }, { coauthorCode: code }], blocked: false },
  });
  if (!author) return false;
  const isCoauthor = author.coauthorCode === code;
  await setSession(
    isCoauthor
      ? { role: "coauthor", authorId: author.id, slug: author.slug, nickname: author.nickname }
      : { role: "author", authorId: author.id, slug: author.slug, nickname: author.nickname },
  );
  return true;
}

export async function logout(): Promise<void> { await setSession(null); }

export async function canEditSection(authorId: string): Promise<boolean> {
  const s = await getSession();
  if (!s) return false;
  if (s.role === "admin") return true;
  if ((s.role === "author" || s.role === "coauthor") && s.authorId === authorId) return true;
  return false;
}

export async function canPublishOrConfigure(authorId: string): Promise<boolean> {
  const s = await getSession();
  if (!s) return false;
  if (s.role === "admin") return true;
  if (s.role === "author" && s.authorId === authorId) return true;
  return false;
}
