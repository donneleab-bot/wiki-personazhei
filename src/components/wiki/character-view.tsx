"use client";

import { useEffect, useState } from "react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Badge } from "@/components/ui/badge";
import { toast } from "sonner";
import { navigate } from "./router";
import { BlockRenderer, InfoboxView } from "./block-renderer";
import { Pencil, FileText, ArrowUp, Share2, FileDown, Link2 } from "lucide-react";
import type { Block, BlockData, InfoboxFieldData } from "@/lib/types";

interface CharacterData {
  character: {
    id: string; slug: string; name: string; type: string; status: string; hidden: boolean;
    excerpt: string | null; pageBg: string | null; pageAccent: string | null; pageWidth: string;
    blocks: { id: string; type: string; data: BlockData }[];
    infobox: InfoboxFieldData[];
    tags: { id: string; name: string; color: string }[];
    author: { id: string; slug: string; nickname: string; avatar: string | null };
  };
  canEdit: boolean;
}

interface Backlink { id: string; name: string; slug: string; type: string; count: number }

export function CharacterView({ slug, charSlug }: { slug: string; charSlug: string }) {
  const [data, setData] = useState<CharacterData | null>(null);
  const [loading, setLoading] = useState(true);
  const [backlinks, setBacklinks] = useState<Backlink[]>([]);

  useEffect(() => {
    let cancelled = false;
    fetch(`/api/authors/${slug}`)
      .then((r) => r.json())
      .then(async (d) => {
        if (cancelled) return;
        if (d.error) throw new Error(d.error);
        const char = (d.characters as { id: string; slug: string; name: string }[]).find((c) => c.slug === charSlug);
        if (!char) throw new Error("Запись не найдена");
        const r = await fetch(`/api/characters/${char.id}`);
        const cd = await r.json();
        if (cancelled) return;
        if (cd.error) throw new Error(cd.error);
        setData(cd);
        fetch(`/api/characters/${char.id}/backlinks`)
          .then((br) => br.json())
          .then((bd) => { if (!cancelled && !bd.error) setBacklinks(bd.backlinks ?? []); })
          .catch(() => {});
      })
      .catch((e) => { if (!cancelled) { toast.error((e as Error).message); navigate({ name: "author", slug }); } })
      .finally(() => { if (!cancelled) setLoading(false); });
    return () => { cancelled = true; };
  }, [slug, charSlug]);

  if (loading || !data) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-12">
        <Skeleton className="h-12 w-2/3" />
        <Skeleton className="mt-4 h-96 w-full" />
      </div>
    );
  }

  const c = data.character;
  const accent = c.pageAccent ?? "#2d2d2d";
  const mainImage = c.infobox.find((f) => f.fieldType === "image")?.value || null;

  const bgStyle: React.CSSProperties = c.pageBg
    ? c.pageBg.startsWith("#")
      ? { background: c.pageBg }
      : { backgroundImage: `url(${c.pageBg})`, backgroundSize: "cover", backgroundPosition: "center", backgroundAttachment: "fixed" }
    : {};

  return (
    <div className="section-themed min-h-screen" style={{ ["--section-accent" as string]: accent, ...bgStyle }}>
      <div className={`mx-auto px-4 py-8 ${c.pageWidth === "wide" ? "max-w-screen-2xl" : "max-w-4xl"}`}>
        <div className="mb-4 flex items-center gap-2 text-xs text-muted-foreground">
          <a href={`#author/${slug}`} className="hover:underline">{c.author.nickname}</a>
          <span>/</span>
          <span className="text-foreground">{c.name}</span>
        </div>

        <div className={`grid gap-6 ${c.infobox.length > 0 ? "lg:grid-cols-[1fr_320px]" : "grid-cols-1"}`}>
          <article>
            <div className="mb-4 flex flex-wrap items-center gap-2">
              <Badge variant="outline" className="text-xs">{typeLabel(c.type)}</Badge>
              {c.tags.map((t) => (
                <span key={t.id} className="rounded px-2 py-0.5 text-xs font-medium text-white" style={{ background: t.color }}>{t.name}</span>
              ))}
              {data.canEdit && c.status !== "published" && <Badge variant="secondary" className="text-xs">{statusLabel(c.status)}</Badge>}
              {data.canEdit && c.hidden && <Badge variant="outline" className="text-xs">скрыт</Badge>}
            </div>

            <div className="wiki-content">
              {c.blocks.map((b) => (
                <BlockRenderer key={b.id} block={{ id: b.id, type: b.type as Block["type"], data: b.data }} />
              ))}
            </div>

            <Card className="mt-8 p-4 text-sm">
              <p className="mb-2 flex items-center gap-1.5 font-medium text-foreground">
                <Link2 className="h-4 w-4" /> Связи
              </p>
              {backlinks.length > 0 ? (
                <div className="space-y-1.5 text-sm text-muted-foreground">
                  <p className="text-xs">Имя «{c.name}» упоминается в других записях этого раздела:</p>
                  <ul className="space-y-1">
                    {backlinks.map((bl) => (
                      <li key={bl.id}>
                        <button onClick={() => navigate({ name: "character", slug, charSlug: bl.slug })} className="text-foreground underline decoration-dotted underline-offset-2 hover:text-[var(--section-accent)]">{bl.name}</button>
                        <span className="ml-2 text-xs text-muted-foreground">— {bl.count} {pluralMatches(bl.count)}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              ) : (
                <p className="text-xs text-muted-foreground">Другие записи этого раздела пока не упоминают «{c.name}» в своих статьях.</p>
              )}
            </Card>
          </article>

          {c.infobox.length > 0 && (
            <aside className="lg:sticky lg:top-20 lg:self-start">
              <InfoboxView name={c.name} excerpt={c.excerpt} fields={c.infobox} mainImage={mainImage} />
            </aside>
          )}
        </div>
      </div>

      <div className="quick-bar">
        {data.canEdit && (
          <Button size="icon" onClick={() => navigate({ name: "character-edit", slug, charId: c.id })} title="Редактировать">
            <Pencil className="h-4 w-4" />
          </Button>
        )}
        <Button size="icon" variant="secondary" asChild title="Экспорт в Word">
          <a href={`/api/characters/${c.id}/export-docx`} target="_blank" rel="noreferrer"><FileText className="h-4 w-4" /></a>
        </Button>
        <Button size="icon" variant="secondary" asChild title="Экспорт в PDF">
          <a href={`/api/characters/${c.id}/export-pdf`} target="_blank" rel="noreferrer"><FileDown className="h-4 w-4" /></a>
        </Button>
        <Button size="icon" variant="secondary" onClick={() => {
          if (navigator.share) { navigator.share({ title: c.name, url: window.location.href }).catch(() => {}); }
          else { navigator.clipboard.writeText(window.location.href); toast.success("Ссылка скопирована"); }
        }} title="Поделиться"><Share2 className="h-4 w-4" /></Button>
        <Button size="icon" variant="secondary" onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })} title="Наверх"><ArrowUp className="h-4 w-4" /></Button>
      </div>
    </div>
  );
}

function typeLabel(t: string): string {
  switch (t) { case "character": return "Персонаж"; case "location": return "Локация"; case "event": return "Событие"; case "item": return "Предмет"; default: return t; }
}
function statusLabel(s: string): string {
  switch (s) { case "draft": return "черновик"; case "review": return "модерация"; case "published": return "опубликовано"; case "archived": return "архив"; default: return s; }
}
function pluralMatches(n: number): string {
  const m10 = n % 10, m100 = n % 100;
  if (m10 === 1 && m100 !== 11) return "упоминание";
  if (m10 >= 2 && m10 <= 4 && (m100 < 10 || m100 >= 20)) return "упоминания";
  return "упоминаний";
}
