"use client";

import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Users, Shield, LogOut, Plus, KeyRound, FileText } from "lucide-react";
import { toast } from "sonner";
import { navigate, type Route } from "./router";
import { fileToBase64 } from "@/lib/storage";

type Session =
  | { role: "admin" }
  | { role: "author"; authorId: string; slug: string; nickname: string }
  | { role: "coauthor"; authorId: string; slug: string; nickname: string }
  | { role: "reader" }
  | null;

export function SiteHeader() {
  const [session, setSession] = useState<Session>(null);
  const [showApply, setShowApply] = useState(false);
  const [showLogin, setShowLogin] = useState(false);

  useEffect(() => {
    fetch("/api/auth/session").then((r) => r.json()).then(setSession).catch(() => setSession({ role: "reader" }));
  }, []);

  async function logout() {
    await fetch("/api/auth/logout", { method: "POST" });
    setSession({ role: "reader" });
    toast.success("Вы вышли");
    navigate({ name: "home" });
    window.dispatchEvent(new Event("auth-change"));
  }

  return (
    <header className="sticky top-0 z-30 w-full border-b border-border bg-background/80 backdrop-blur">
      <div className="mx-auto flex h-14 max-w-6xl items-center justify-between px-4">
        <a href="#" className="flex items-center gap-2 text-sm font-semibold tracking-tight" onClick={() => navigate({ name: "home" })}>
          <span className="grid h-7 w-7 place-items-center rounded-md bg-primary text-primary-foreground">
            <FileText className="h-4 w-4" />
          </span>
          <span>Вики персонажей</span>
        </a>

        <nav className="flex items-center gap-2">
          {session?.role === "admin" && (
            <Button size="sm" variant="ghost" onClick={() => navigate({ name: "admin" })}>
              <Shield className="mr-1 h-4 w-4" /> Админ-панель
            </Button>
          )}
          {(session?.role === "author" || session?.role === "coauthor") && (
            <Button size="sm" variant="ghost" onClick={() => navigate({ name: "author", slug: session.slug })}>
              <Users className="mr-1 h-4 w-4" /> Мой раздел
            </Button>
          )}

          <Button size="sm" variant="outline" onClick={() => setShowApply(true)}>
            <Plus className="mr-1 h-4 w-4" /> Подать заявку
          </Button>

          {session && session.role !== "reader" ? (
            <Button size="sm" variant="ghost" onClick={logout}>
              <LogOut className="mr-1 h-4 w-4" /> Выйти
            </Button>
          ) : (
            <Button size="sm" onClick={() => setShowLogin(true)}>
              <KeyRound className="mr-1 h-4 w-4" /> Вход
            </Button>
          )}
        </nav>
      </div>

      <ApplyDialog open={showApply} onOpenChange={setShowApply} />
      <LoginDialog open={showLogin} onOpenChange={setShowLogin} onLoggedIn={(s) => setSession(s)} />
    </header>
  );
}

function ApplyDialog({ open, onOpenChange }: { open: boolean; onOpenChange: (v: boolean) => void }) {
  const [nickname, setNickname] = useState("");
  const [contact, setContact] = useState("");
  const [comment, setComment] = useState("");
  const [avatar, setAvatar] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function submit() {
    if (nickname.trim().length < 2) { toast.error("Никнейм должен быть не короче 2 символов"); return; }
    setLoading(true);
    try {
      const res = await fetch("/api/applications", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ nickname, contact, comment, avatar }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Ошибка");
      toast.success("Заявка отправлена! Ожидайте одобрения админом.");
      setNickname(""); setContact(""); setComment(""); setAvatar(null);
      onOpenChange(false);
    } catch (e) { toast.error((e as Error).message); } finally { setLoading(false); }
  }

  async function onAvatar(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 2 * 1024 * 1024) { toast.error("Аватар должен быть не больше 2 МБ"); return; }
    const b64 = await fileToBase64(file);
    setAvatar(b64);
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>Подать заявку на свой раздел</DialogTitle>
          <DialogDescription>Имитация Google-входа: введите желаемый никнейм, загрузите аватарку и оставьте контакт. Заявка попадёт в очередь модерации.</DialogDescription>
        </DialogHeader>
        <div className="space-y-4">
          <div className="flex items-center gap-3">
            <Avatar className="h-14 w-14">
              {avatar ? <AvatarImage src={avatar} /> : null}
              <AvatarFallback>{nickname.slice(0, 2).toUpperCase() || "?"}</AvatarFallback>
            </Avatar>
            <div>
              <Label className="text-xs">Аватар (до 2 МБ)</Label>
              <Input type="file" accept="image/*" onChange={onAvatar} className="h-8 text-xs" />
            </div>
          </div>
          <div>
            <Label htmlFor="nickname">Никнейм *</Label>
            <Input id="nickname" value={nickname} onChange={(e) => setNickname(e.target.value)} placeholder="Лунный Картограф" />
          </div>
          <div>
            <Label htmlFor="contact">Контакт (email/telegram)</Label>
            <Input id="contact" value={contact} onChange={(e) => setContact(e.target.value)} placeholder="@username или you@mail.ru" />
          </div>
          <div>
            <Label htmlFor="comment">Комментарий</Label>
            <Textarea id="comment" value={comment} onChange={(e) => setComment(e.target.value)} placeholder="О чём будет ваш раздел?" rows={3} />
          </div>
        </div>
        <DialogFooter>
          <Button variant="ghost" onClick={() => onOpenChange(false)}>Отмена</Button>
          <Button onClick={submit} disabled={loading}>{loading ? "Отправка..." : "Отправить"}</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function LoginDialog({ open, onOpenChange, onLoggedIn }: { open: boolean; onOpenChange: (v: boolean) => void; onLoggedIn: (s: Session) => void }) {
  const [code, setCode] = useState("");
  const [loading, setLoading] = useState(false);

  async function submit() {
    if (!code.trim()) { toast.error("Введите код доступа"); return; }
    setLoading(true);
    try {
      let res = await fetch("/api/auth/master", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ code }) });
      if (res.ok) {
        toast.success("Вход выполнен: супер-админ");
        onLoggedIn({ role: "admin" });
        navigate({ name: "admin" });
        onOpenChange(false);
        window.dispatchEvent(new Event("auth-change"));
        return;
      }
      res = await fetch("/api/auth/author", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ code }) });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Неверный код");
      toast.success("Вход выполнен: автор");
      const sess = await fetch("/api/auth/session").then((r) => r.json());
      onLoggedIn(sess);
      if (sess.role === "author" || sess.role === "coauthor") navigate({ name: "author", slug: sess.slug });
      onOpenChange(false);
      window.dispatchEvent(new Event("auth-change"));
    } catch (e) { toast.error((e as Error).message); } finally { setLoading(false); }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-sm">
        <DialogHeader>
          <DialogTitle>Вход для админа / автора</DialogTitle>
          <DialogDescription>Введите секретный код доступа. Мастер-код открывает админ-панель, код автора — режим редактора в его разделе.</DialogDescription>
        </DialogHeader>
        <div className="space-y-3">
          <div>
            <Label htmlFor="code">Код доступа</Label>
            <Input id="code" value={code} onChange={(e) => setCode(e.target.value)} placeholder="MASTER-... или AUTH-..." onKeyDown={(e) => { if (e.key === "Enter") submit(); }} />
          </div>
          <p className="text-xs text-muted-foreground">
            Демо-коды: мастер <code className="font-mono">MASTER-2026-WIKI</code>, автор 1 <code className="font-mono">AUTH-QKZK</code>, автор 2 <code className="font-mono">AUTH-LKUE</code>.
          </p>
        </div>
        <DialogFooter>
          <Button variant="ghost" onClick={() => onOpenChange(false)}>Отмена</Button>
          <Button onClick={submit} disabled={loading}>{loading ? "Проверка..." : "Войти"}</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

export type { Route };
