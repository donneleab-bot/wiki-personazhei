"use client";

import { type ReactNode, useState } from "react";
import type { Block, BlockData, InfoboxFieldData } from "@/lib/types";
import { ChevronRight, AlertTriangle, Lightbulb, ScrollText, Info, X, ChevronLeft } from "lucide-react";

export function BlockRenderer({ block }: { block: Block }) {
  const d = block.data;
  switch (block.type) {
    case "h1": case "h2": case "h3": return renderHeading(block.type, d);
    case "paragraph": return <p style={alignOf(d.align)}>{renderRichText(d.text)}</p>;
    case "quote": return <blockquote style={alignOf(d.align)}>{renderRichText(d.text)}</blockquote>;
    case "divider": return <hr />;
    case "callout": return <Callout type={d.calloutType ?? "info"} icon={d.icon} text={d.text} />;
    case "bulletList": return (<ul>{(d.items ?? []).map((it, i) => <li key={i}>{renderRichText(it)}</li>)}</ul>);
    case "numberedList": return (<ol>{(d.items ?? []).map((it, i) => <li key={i}>{renderRichText(it)}</li>)}</ol>);
    case "spoiler": case "toggleItem": return <Toggle summary={d.summary ?? "Скрытый текст"} content={d.content} />;
    case "image": return <ImageBlock d={d} />;
    case "table": return <TableBlock d={d} />;
    case "code": return <pre><code>{String(d.text ?? "")}</code></pre>;
    case "columns": return <ColumnsBlock d={d} />;
    case "embed": return <EmbedBlock d={d} />;
    case "gallery": return <GalleryBlock d={d} />;
    default: return null;
  }
}

function renderHeading(type: string, d: BlockData) {
  const Tag = type as "h1" | "h2" | "h3";
  return <Tag style={alignOf(d.align)}>{renderRichText(d.text)}</Tag>;
}

function alignOf(a?: string): React.CSSProperties {
  switch (a) { case "center": return { textAlign: "center" }; case "right": return { textAlign: "right" }; case "justify": return { textAlign: "justify" }; default: return { textAlign: "left" }; }
}

export function renderRichText(text: unknown): ReactNode {
  if (typeof text === "string") {
    return text.split("\n").map((line, i, arr) => (<span key={i}>{line}{i < arr.length - 1 && <br />}</span>));
  }
  if (Array.isArray(text)) {
    return (text as { text?: string; bold?: boolean; italic?: boolean; strike?: boolean; color?: string; highlight?: string; sup?: boolean; sub?: boolean; link?: string; font?: string }[]).map((seg, i) => {
      let inner: ReactNode = seg.text ?? "";
      const style: React.CSSProperties = {};
      if (seg.color) style.color = seg.color;
      if (seg.highlight) style.backgroundColor = seg.highlight;
      if (seg.font === "mono") style.fontFamily = "var(--font-geist-mono), monospace";
      if (seg.font === "serif") style.fontFamily = "Georgia, serif";
      if (seg.font === "hand") style.fontFamily = "cursive";
      if (seg.bold) style.fontWeight = "bold";
      if (seg.italic) style.fontStyle = "italic";
      if (seg.strike) style.textDecoration = "line-through";
      if (seg.sup) return <sup key={i} style={style}>{inner}</sup>;
      if (seg.sub) return <sub key={i} style={style}>{inner}</sub>;
      if (seg.link) return <a key={i} href={seg.link} target={seg.link.startsWith("http") ? "_blank" : undefined} rel="noreferrer" style={style}>{inner}</a>;
      return <span key={i} style={style}>{inner}</span>;
    });
  }
  return String(text ?? "");
}

function Callout({ type, icon, text }: { type: string; icon?: string; text: unknown }) {
  const Icon = type === "warning" ? AlertTriangle : type === "note" ? Lightbulb : type === "lore" ? ScrollText : Info;
  const label = type === "warning" ? "Внимание" : type === "note" ? "Заметка" : type === "lore" ? "Лор" : "Информация";
  return (<div className={`callout callout-${type}`}><span className="callout-icon">{icon || <Icon className="inline h-4 w-4" />}</span><div className="callout-body"><span className="callout-label">{label}</span>{renderRichText(text)}</div></div>);
}

function Toggle({ summary, content }: { summary: string; content?: BlockData[] }) {
  const [open, setOpen] = useState(false);
  return (<div><div className="spoiler-toggle" onClick={() => setOpen((o) => !o)}><ChevronRight className={`h-4 w-4 transition ${open ? "rotate-90" : ""}`} /><span>{summary}</span></div>{open && content && (<div className="spoiler-content wiki-content">{content.map((b, i) => (<BlockRenderer key={i} block={{ id: `c-${i}`, type: inferType(b), data: b }} />))}</div>)}</div>);
}

function inferType(d: BlockData): Block["type"] {
  if (d.level === 1) return "h1"; if (d.level === 2) return "h2"; if (d.level === 3) return "h3";
  if (d.calloutType) return "callout"; if (d.summary !== undefined) return "spoiler";
  if (d.items) return "bulletList"; if (d.headers || d.rows) return "table";
  if (d.src) return "image"; if (d.embedUrl) return "embed"; if (d.columns) return "columns"; if (d.images) return "gallery";
  if (d.text !== undefined) return "paragraph"; return "paragraph";
}

function ImageBlock({ d }: { d: BlockData }) {
  const width = `${d.width ?? 50}%`;
  const align = d.float === "left" || d.float === "right" ? d.float : "center";
  if (align === "left" || align === "right") {
    return (<figure style={{ float: align, width, margin: align === "left" ? "0 1em 0.5em 0" : "0 0 0.5em 1em" }}><img src={d.src} alt={d.caption ?? ""} />{d.caption && <figcaption className="text-xs text-muted-foreground" style={{ textAlign: "center" }}>{d.caption}</figcaption>}</figure>);
  }
  return (<figure style={{ width, margin: "0.6em auto", textAlign: "center" }}><img src={d.src} alt={d.caption ?? ""} style={{ display: "block", margin: "0 auto" }} />{d.caption && <figcaption className="text-xs text-muted-foreground mt-1">{d.caption}</figcaption>}</figure>);
}

function TableBlock({ d }: { d: BlockData }) {
  const headers = d.headers ?? []; const rows = d.rows ?? [];
  return (<table>{headers.length > 0 && (<thead><tr>{headers.map((h, i) => <th key={i}>{renderRichText(h)}</th>)}</tr></thead>)}<tbody>{rows.map((r, i) => (<tr key={i}>{r.map((c, j) => <td key={j}>{renderRichText(c)}</td>)}</tr>))}</tbody></table>);
}

export function InfoboxView({ name, excerpt, fields, mainImage }: { name: string; excerpt?: string | null; fields: InfoboxFieldData[]; mainImage?: string | null }) {
  const groups: Record<string, InfoboxFieldData[]> = {}; const order: string[] = [];
  for (const f of fields) { const g = f.group || ""; if (!groups[g]) { groups[g] = []; order.push(g); } groups[g].push(f); }
  return (<aside className="infobox"><div className="infobox-title">{name}</div>{mainImage && <img src={mainImage} alt={name} className="infobox-image" />}{excerpt && <div className="border-b border-border px-3 py-2 text-sm italic text-muted-foreground">{excerpt}</div>}<div>{order.map((g) => (<div key={g}>{g && <div className="bg-muted px-3 py-1 text-[10px] font-semibold uppercase tracking-wide text-muted-foreground">{g}</div>}{groups[g].map((f) => (<InfoboxRow key={f.id} f={f} />))}</div>))}</div></aside>);
}

function InfoboxRow({ f }: { f: InfoboxFieldData }) {
  const [revealed, setRevealed] = useState(false);
  if (f.isSpoiler && !revealed) { return (<div className="infobox-row"><div className="infobox-label">{f.label}</div><div className="infobox-value spoiler" onClick={() => setRevealed(true)}>скрыто — нажмите</div></div>); }
  return (<div className="infobox-row"><div className="infobox-label">{f.label}</div><div className="infobox-value">{renderInfoboxValue(f)}</div></div>);
}

function renderInfoboxValue(f: InfoboxFieldData): ReactNode {
  if (f.fieldType === "progress") { const pct = f.numValue ?? 0; return (<div className="flex items-center gap-2"><div className="h-2 flex-1 overflow-hidden rounded bg-muted"><div className="h-full rounded" style={{ width: `${pct}%`, background: "var(--section-accent, currentColor)" }} /></div><span className="text-xs tabular-nums">{pct}%</span></div>); }
  if (f.fieldType === "link" && f.value) return <a href={f.value} target="_blank" rel="noreferrer">{f.value}</a>;
  if (f.fieldType === "image" && f.value) return <img src={f.value} alt={f.label} className="max-h-24 rounded" />;
  if (f.fieldType === "date" && f.value) return new Date(f.value).toLocaleDateString("ru-RU");
  return <span>{f.value ?? "—"}</span>;
}

function ColumnsBlock({ d }: { d: BlockData }) {
  const cols = d.columns ?? []; if (cols.length === 0) return null;
  return (<div className="my-2 grid gap-4" style={{ gridTemplateColumns: `repeat(${cols.length}, minmax(0, 1fr))` }}>{cols.map((col, i) => (<div key={i} className="wiki-content">{col.map((b, j) => (<BlockRenderer key={j} block={{ id: `col-${i}-${j}`, type: inferType(b), data: b }} />))}</div>))}</div>);
}

function EmbedBlock({ d }: { d: BlockData }) {
  const url = d.embedUrl ?? "";
  if (!url) return <div className="rounded border border-dashed p-4 text-center text-xs text-muted-foreground">[Embed: URL не задан]</div>;
  const embed = normalizeEmbed(url, d.embedType ?? "generic");
  if (!embed) { return (<div className="rounded border bg-muted/30 p-3 text-center"><a href={url} target="_blank" rel="noreferrer" className="text-sm underline">{url}</a><p className="mt-1 text-xs text-muted-foreground">Внешний ресурс (откроется в новой вкладке)</p></div>); }
  return (<div className="my-2" style={{ maxWidth: "100%" }}><div className="relative w-full" style={{ paddingTop: embed.aspect }}><iframe src={embed.src} className="absolute inset-0 h-full w-full rounded-lg border-0" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture" allowFullScreen loading="lazy" title="embed" /></div>{embed.caption && <p className="mt-1 text-center text-xs text-muted-foreground">{embed.caption}</p>}</div>);
}

function normalizeEmbed(url: string, hint: string): { src: string; aspect: string; caption?: string } | null {
  try {
    const u = new URL(url); const host = u.hostname.replace(/^www\./, "");
    if (host === "youtube.com" || host === "youtu.be" || hint === "youtube") { const videoId = host === "youtu.be" ? u.pathname.slice(1) : u.searchParams.get("v") || u.pathname.split("/").pop(); if (videoId) return { src: `https://www.youtube.com/embed/${videoId}`, aspect: "56.25%", caption: "YouTube" }; }
    if (host === "vimeo.com" || hint === "vimeo") { const id = u.pathname.split("/").filter(Boolean).pop(); if (id) return { src: `https://player.vimeo.com/video/${id}`, aspect: "56.25%", caption: "Vimeo" }; }
    if (host.endsWith("spotify.com") || hint === "spotify") { return { src: url.replace("open.spotify.com/", "open.spotify.com/embed/"), aspect: "25%", caption: "Spotify" }; }
    if (host.endsWith("soundcloud.com") || hint === "soundcloud") { return { src: `https://w.soundcloud.com/player/?url=${encodeURIComponent(url)}&color=%23ff5500`, aspect: "33%", caption: "SoundCloud" }; }
    return null;
  } catch { return null; }
}

function GalleryBlock({ d }: { d: BlockData }) {
  const images = d.images ?? []; const [active, setActive] = useState<number | null>(null);
  if (images.length === 0) return null;
  return (<><div className="my-2 grid grid-cols-2 gap-2 sm:grid-cols-3">{images.map((img, i) => (<button key={i} onClick={() => setActive(i)} className="group relative overflow-hidden rounded-lg border bg-muted"><img src={img.src} alt={img.caption ?? ""} className="aspect-square w-full object-cover transition group-hover:scale-105" />{img.caption && <span className="absolute inset-x-0 bottom-0 bg-black/60 px-2 py-1 text-left text-[10px] text-white">{img.caption}</span>}</button>))}</div>{active !== null && (<div className="fixed inset-0 z-50 flex items-center justify-center bg-black/90 p-4" onClick={() => setActive(null)}><button className="absolute right-4 top-4 text-white/80 hover:text-white" onClick={() => setActive(null)}><X className="h-6 w-6" /></button>{images.length > 1 && (<><button className="absolute left-4 text-white/80 hover:text-white" onClick={(e) => { e.stopPropagation(); setActive((a) => (a === null ? 0 : (a - 1 + images.length) % images.length)); }}><ChevronLeft className="h-8 w-8" /></button><button className="absolute right-4 text-white/80 hover:text-white top-1/2 -translate-y-1/2" onClick={(e) => { e.stopPropagation(); setActive((a) => (a === null ? 0 : (a + 1) % images.length)); }}><ChevronRight className="h-8 w-8" /></button></>)}<figure className="max-h-[90vh] max-w-[90vw]" onClick={(e) => e.stopPropagation()}><img src={images[active].src} alt={images[active].caption ?? ""} className="max-h-[80vh] max-w-full object-contain rounded-lg" />{images[active].caption && <figcaption className="mt-3 text-center text-sm text-white/80">{images[active].caption}</figcaption>}<p className="mt-1 text-center text-xs text-white/40">{active + 1} / {images.length}</p></figure></div>)}</>);
}
