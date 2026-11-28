// Мастер-код супер-админа и общие коды доступа.
export const MASTER_CODE = process.env.MASTER_CODE || "MASTER-2026-WIKI";

export function generateAuthorCode(): string {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let code = "";
  for (let i = 0; i < 4; i++) code += chars[Math.floor(Math.random() * chars.length)];
  return `AUTH-${code}`;
}

export function generateCoauthorCode(): string {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let code = "";
  for (let i = 0; i < 4; i++) code += chars[Math.floor(Math.random() * chars.length)];
  return `COAUTH-${code}`;
}

export function slugify(input: string): string {
  const base = input.toLowerCase().trim().replace(/[^a-z0-9а-яё\-_\s]/giu, "").replace(/\s+/g, "-").replace(/-+/g, "-");
  const map: Record<string, string> = {
    а: "a", б: "b", в: "v", г: "g", д: "d", е: "e", ё: "yo", ж: "zh",
    з: "z", и: "i", й: "y", к: "k", л: "l", м: "m", н: "n", о: "o",
    п: "p", р: "r", с: "s", т: "t", у: "u", ф: "f", х: "h", ц: "ts",
    ч: "ch", ш: "sh", щ: "sch", ъ: "", ы: "y", ь: "", э: "e", ю: "yu", я: "ya",
  };
  let out = "";
  for (const ch of base) out += map[ch] ?? ch;
  return out.replace(/-+/g, "-").replace(/^-|-$/g, "") || `author-${Date.now()}`;
}
