"use client";

import { useEffect, useMemo, useState } from "react";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Label } from "@/components/ui/label";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter,
} from "@/components/ui/dialog";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";
import { Search, Plus, Settings, LayoutGrid, List, ExternalLink } from "lucide-react";
import { navigate } from "./router";
import { toast } from "sonner";
import { slugify } from "@/lib/codes";

interface SectionData {
  author: { id: string; slug: string; nickname: string; avatar: string | null; bio: string | null; blocked: boolean };
  theme: {
    accent: string; bgMode: string; bgColor: string | null;
    headingFont: string; bodyFont: string;
    cardLayout: string; cardSize: string; cardRadius: number;
  } | null;
  header: {
    bannerType: string; bannerValue: string; logo: string | null;
    title: string; titleFont: string; titleSize: number; titleColor: string; titleShadow: boolean;
    subtitle: string | null;
    navItemsJson: string; socialsJson: string;
  } | null;
  tags: { id: string; name: string; color: string }[];
  characters: {
    id: string; slug: string; name: string; type: string; excerpt: string | null;
    pageAccent: string | null; status: string; hidden: boolean; sortIndex: number;
    tags: { name: string; color: string }[];
  }[];
  canEdit: boolean;
}

export function SectionView({ slug }: { slug: string }) {
  const [data, setData] = useState<SectionData | null>(null);
  const [search, setSearch] = useState("");
  const [filterTag, setFilterTag] = useState<string>("");
  const [filterType, setFilterType] = useState<string>("");
  const [filterStatus, setFilterStatus] = useState<string>("");
  const [showCreate, setShowCreate] = useState(false);

  useEffect(() => {
    let cancelled = false;
    fetch(`/api/authors/${slug}`)
      .then((r) => r.json())
      .then((d) => {
        if (cancelled) return;
        if (d.error) throw new Error(d.error);
        setData(d);
      })
      .catch((e) => { if (!cancelled) toast.error((e as Error).message); });
    return () => { cancelled = true; };
  }, [slug]);

  useEffect(() => {
    const onAuth = () => {
      fetch(`/api/authors/${slug}`)
        .then((r) => r.json())
        .then((d) => { if (!d.error) setData(d); })
        .catch(() => {});
    };
    window.addEventListener("auth-change", onAuth);
    return () => window.removeEventListener("auth-change", onAuth);
  }, [slug]);

  const filtered = useMemo(() => {
    if (!data) return [];
    return data.characters.filter((c) => {
      if (search && !c.name.toLowerCase().includes(search.toLowerCase()) && !(c.excerpt ?? "").toLowerCase().includes(search.toLowerCase())) return false;
      if (filterTag && !c.tags.some((t) => t.name === filterTag)) return false;
      if (filterType && c.type !== filterType) return false;
      if (filterStatus && c.status !== filterStatus) return false;
      return true;
    });
  }, [data, search, filterTag, filterType, filterStatus]);

  if (!data) {
    return (
      <div className="mx-auto max-w-6xl px-4 py-12">
        <Skeleton className="h-48 w-full rounded-lg" />
        <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3, 4, 5, 6].map((i) => <Skeleton key={i} className="h-44" />)}
        </div>
      </div>
    );
  }

  if (data.author.blocked) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-20 text-center">
        <h2 className="text-2xl font-bold">Раздел заблокирован</h2>
        <p className="mt-2 text-muted-foreground">Этот раздел временно заморожен администрацией.</p>
      </div>
    );
  }

  const theme = data.theme;
  const header = data.header;
  const accent = theme?.accent ?? "#2d2d2d";
  const bgMode = theme?.bgMode ?? "light";
  const bgColor = theme?.bgColor ?? "#fafafa";
  const headingFont = theme?.headingFont ?? "Inter";
  const bodyFont = theme?.bodyFont ?? "Inter";
  const cardLayout = theme?.cardLayout ?? "grid";
  const cardSize = theme?.cardSize ?? "md";
  const cardRadius = theme?.cardRadius ?? 12;

  const sizeClass = cardSize === "sm" ? "p-3" : cardSize === "lg" ? "p-7" : "p-5";

  const navItems: { label: string; url: string }[] = header?.navItemsJson ? JSON.parse(header.navItemsJson) : [];
  const socials: { platform: string; url: string }[] = header?.socialsJson ? JSON.parse(header.socialsJson) : [];

  const bgStyle: React.CSSProperties =
    bgMode === "dark"
      ? { background: bgColor ?? "#0f0a0c", color: "#f0f0f0" }
      : bgMode === "custom"
      ? { background: bgColor ?? "#fafafa" }
      : {};

  return (
    <div className="section-themed" style={{ ["--section-accent" as string]: accent, ...bgStyle }} data-bg-mode={bgMode}>
      <header className="relative w-full overflow-hidden border-b border-border">
        <div
          className="absolute inset-0"
          style={
            header?.bannerType === "image"
              ? { backgroundImage: `url(${header?.bannerValue})`, backgroundSize: "cover", backgroundPosition: "center" }
              : header?.bannerType === "gradient"
              ? { background: header?.bannerValue }
              : { background: header?.bannerValue ?? "#fafafa" }
          }
        />
        <div className="absolute inset-0 bg-gradient-to-t from-black/40 to-transparent" />
        <div className="relative mx-auto flex max-w-6xl flex-col items-center gap-3 px-4 py-12 text-center">
          {header?.logo || data.author.avatar ? (
            <img src={header?.logo ?? data.author.avatar ?? ""} alt="" className="h-20 w-20 rounded-full border-2 border-white/30 object-cover" />
          ) : null}
          <h1
            className="px-4"
            style={{
              fontFamily: headingFont,
              fontSize: `${header?.titleSize ?? 36}px`,
              color: header?.titleColor ?? "#111",
              textShadow: header?.titleShadow ? "0 2px 8px rgba(0,0,0,0.5)" : "none",
              fontWeight: 700,
              lineHeight: 1.1,
            }}
          >
            {header?.title || data.author.nickname}
          </h1>
          {header?.subtitle && (
            <p className="text-sm opacity-80" style={{ color: header?.titleColor ?? "#111" }}>{header.subtitle}</p>
          )}
          {navItems.length > 0 && (
            <nav className="mt-2 flex flex-wrap items-center justify-center gap-1 text-xs">
              {navItems.map((n, i) => (
                <a key={i} href={n.url || "#"} target={n.url?.startsWith("http") ? "_blank" : undefined} className="rounded-md px-2.5 py-1 transition hover:bg-white/20" style={{ color: header?.titleColor ?? "#111" }}>
                  {n.label}
                </a>
              ))}
            </nav>
          )}
          {socials.length > 0 && (
            <div className="mt-1 flex items-center gap-2">
              {socials.map((s, i) => (
                <a key={i} href={s.url} target="_blank" rel="noreferrer" className="rounded-md border border-white/30 px-2 py-0.5 text-[10px] uppercase tracking-wide transition hover:bg-white/20" style={{ color: header?.titleColor ?? "#111" }}>
                  {s.platform}
                </a>
              ))}
            </div>
          )}
        </div>
      </header>

      <div className="sticky top-14 z-20 border-b border-border bg-background/80 backdrop-blur">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-2 px-4 py-2">
          <div className="relative flex-1 min-w-[200px]">
            <Search className="absolute left-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Поиск по имени и описанию..." className="pl-8" />
          </div>
          {data.tags.length > 0 && (
            <Select value={filterTag || "__all"} onValueChange={(v) => setFilterTag(v === "__all" ? "" : v)}>
              <SelectTrigger className="w-[140px]"><SelectValue placeholder="Тег" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="__all">Все теги</SelectItem>
                {data.tags.map((t) => <SelectItem key={t.id} value={t.name}>{t.name}</SelectItem>)}
              </SelectContent>
            </Select>
          )}
          <Select value={filterType || "__all"} onValueChange={(v) => setFilterType(v === "__all" ? "" : v)}>
            <SelectTrigger className="w-[140px]"><SelectValue placeholder="Тип" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="__all">Все типы</SelectItem>
              <SelectItem value="character">Персонажи</SelectItem>
              <SelectItem value="location">Локации</SelectItem>
              <SelectItem value="event">События</SelectItem>
              <SelectItem value="item">Предметы</SelectItem>
            </SelectContent>
          </Select>
          {data.canEdit && (
            <Select value={filterStatus || "__all"} onValueChange={(v) => setFilterStatus(v === "__all" ? "" : v)}>
              <SelectTrigger className="w-[140px]"><SelectValue placeholder="Статус" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="__all">Все статусы</SelectItem>
                <SelectItem value="draft">Черновик</SelectItem>
                <SelectItem value="published">Опубликовано</SelectItem>
                <SelectItem value="archived">Архив</SelectItem>
              </SelectContent>
            </Select>
          )}
          {data.canEdit && (
            <div className="ml-auto flex items-center gap-2">
              <Button size="sm" variant="outline" onClick={() => navigate({ name: "section-manager", slug })}>
                <LayoutGrid className="mr-1 h-4 w-4" /> Контент
              </Button>
              <Button size="sm" variant="outline" onClick={() => navigate({ name: "section-designer", slug })}>
                <Settings className="mr-1 h-4 w-4" /> Дизайн
              </Button>
              <Button size="sm" onClick={() => setShowCreate(true)}>
                <Plus className="mr-1 h-4 w-4" /> Создать
              </Button>
            </div>
          )}
        </div>
      </div>

      <main className="mx-auto max-w-6xl px-4 py-8" style={{ fontFamily: bodyFont }}>
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-lg font-semibold" style={{ fontFamily: headingFont }}>
            {filtered.length} {pluralRu(filtered.length, ["запись", "записи", "записей"])}
          </h2>
          <span className="text-xs text-muted-foreground">
            {cardLayout === "grid" ? <LayoutGrid className="inline h-3 w-3" /> : <List className="inline h-3 w-3" />} {cardLayout}
          </span>
        </div>

        {filtered.length === 0 ? (
          <Card className="flex flex-col items-center justify-center gap-3 p-12 text-center">
            <p className="text-sm text-muted-foreground">Нет записей по фильтру. {data.canEdit && "Создайте первого персонажа!"}</p>
          </Card>
        ) : cardLayout === "list" ? (
          <div className="space-y-2">
            {filtered.map((c) => (
              <CharacterRow key={c.id} c={c} slug={slug} sizeClass={sizeClass} canEdit={data.canEdit} />
            ))}
          </div>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {filtered.map((c) => (
              <CharacterCard key={c.id} c={c} slug={slug} sizeClass={sizeClass} radius={cardRadius} canEdit={data.canEdit} />
            ))}
          </div>
        )}
      </main>

      <CreateCharacterDialog open={showCreate} onOpenChange={setShowCreate} slug={slug} />
    </div>
  );
}

function CreateCharacterDialog({ open, onOpenChange, slug }: { open: boolean; onOpenChange: (v: boolean) => void; slug: string }) {
  const [name, setName] = useState("");
  const [type, setType] = useState("character");
  const [excerpt, setExcerpt] = useState("");
  const [loading, setLoading] = useState(false);

  function reset() { setName(""); setType("character"); setExcerpt(""); }

  async function submit() {
    if (name.trim().length < 1) { toast.error("Введите имя"); return; }
    setLoading(true);
    const res = await fetch(`/api/authors/${slug}/characters`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name, type, slug: slugify(name), status: "draft", excerpt }),
    });
    const data = await res.json();
    setLoading(false);
    if (!res.ok) { toast.error(data.error || "Ошибка"); return; }
    toast.success("Создано! Переходим в редактор");
    reset();
    onOpenChange(false);
    navigate({ name: "character-edit", slug, charId: data.id });
  }

  return (
    <Dialog open={open} onOpenChange={(v) => { if (!v) reset(); onOpenChange(v); }}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>Новая запись</DialogTitle>
          <DialogDescription>Создаётся как черновик. После редактирования можно опубликовать.</DialogDescription>
        </DialogHeader>
        <div className="space-y-3">
          <div>
            <Label htmlFor="c-name">Имя *</Label>
            <Input id="c-name" value={name} onChange={(e) => setName(e.target.value)} placeholder="Эрион Безымянный" autoFocus onKeyDown={(e) => { if (e.key === "Enter" && !loading) submit(); }} />
          </div>
          <div>
            <Label htmlFor="c-type">Тип записи</Label>
            <Select value={type} onValueChange={setType}>
              <SelectTrigger id="c-type"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="character">Персонаж</SelectItem>
                <SelectItem value="location">Локация</SelectItem>
                <SelectItem value="event">Событие</SelectItem>
                <SelectItem value="item">Предмет</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div>
            <Label htmlFor="c-excerpt">Краткое описание</Label>
            <Textarea id="c-excerpt" value={excerpt} onChange={(e) => setExcerpt(e.target.value)} rows={2} placeholder="Одно предложение для карточки" />
          </div>
        </div>
        <DialogFooter>
          <Button variant="ghost" onClick={() => onOpenChange(false)}>Отмена</Button>
          <Button onClick={submit} disabled={loading}>{loading ? "Создание..." : "Создать"}</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function CharacterCard({ c, slug, sizeClass, radius, canEdit }: {
  c: SectionData["characters"][number];
  slug: string;
  sizeClass: string;
  radius: number;
  canEdit: boolean;
}) {
  const accent = c.pageAccent ?? "";
  return (
    <button onClick={() => navigate({ name: "character", slug, charSlug: c.slug })} className="group text-left">
      <Card className={`flex h-full flex-col gap-3 transition hover:-translate-y-0.5 hover:shadow-md ${sizeClass}`} style={{ borderRadius: `${radius}px`, borderTop: accent ? `3px solid ${accent}` : undefined }}>
        <div className="flex items-start justify-between gap-2">
          <h3 className="font-semibold leading-tight">{c.name}</h3>
          {canEdit && c.status !== "published" && (<Badge variant="secondary" className="shrink-0 text-[10px]">{statusLabel(c.status)}</Badge>)}
          {canEdit && c.hidden && (<Badge variant="outline" className="shrink-0 text-[10px]">скрыт</Badge>)}
        </div>
        <p className="text-xs uppercase tracking-wide text-muted-foreground">{typeLabel(c.type)}</p>
        {c.excerpt && <p className="line-clamp-2 text-sm text-muted-foreground">{c.excerpt}</p>}
        {c.tags.length > 0 && (
          <div className="mt-auto flex flex-wrap gap-1">
            {c.tags.slice(0, 4).map((t) => (
              <span key={t.name} className="rounded px-1.5 py-0.5 text-[10px] font-medium text-white" style={{ background: t.color }}>{t.name}</span>
            ))}
          </div>
        )}
      </Card>
    </button>
  );
}

function CharacterRow({ c, slug, sizeClass, canEdit }: { c: SectionData["characters"][number]; slug: string; sizeClass: string; canEdit: boolean }) {
  return (
    <button onClick={() => navigate({ name: "character", slug, charSlug: c.slug })} className="block w-full text-left">
      <Card className={`flex items-center justify-between gap-3 transition hover:bg-muted/40 ${sizeClass}`}>
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2">
            <h3 className="truncate font-medium">{c.name}</h3>
            {canEdit && c.status !== "published" && <Badge variant="secondary" className="text-[10px]">{statusLabel(c.status)}</Badge>}
            {canEdit && c.hidden && <Badge variant="outline" className="text-[10px]">скрыт</Badge>}
          </div>
          <p className="text-xs text-muted-foreground">
            {typeLabel(c.type)}
            {c.excerpt ? ` · ${c.excerpt.slice(0, 80)}${c.excerpt.length > 80 ? "…" : ""}` : ""}
          </p>
        </div>
        <div className="flex shrink-0 items-center gap-1">
          {c.tags.slice(0, 3).map((t) => (
            <span key={t.name} className="rounded px-1.5 py-0.5 text-[10px] font-medium text-white" style={{ background: t.color }}>{t.name}</span>
          ))}
          <ExternalLink className="h-3.5 w-3.5 text-muted-foreground" />
        </div>
      </Card>
    </button>
  );
}

function statusLabel(s: string): string {
  switch (s) { case "draft": return "черновик"; case "review": return "модерация"; case "published": return "опубликовано"; case "archived": return "архив"; default: return s; }
}

function typeLabel(t: string): string {
  switch (t) { case "character": return "Персонаж"; case "location": return "Локация"; case "event": return "Событие"; case "item": return "Предмет"; default: return t; }
}

function pluralRu(n: number, forms: [string, string, string]): string {
  const m10 = n % 10, m100 = n % 100;
  if (m10 === 1 && m100 !== 11) return forms[0];
  if (m10 >= 2 && m10 <= 4 && (m100 < 10 || m100 >= 20)) return forms[1];
  return forms[2];
}
