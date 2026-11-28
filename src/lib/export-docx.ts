// Генерация DOCX-документа из статьи о персонаже.
// Сохраняет инфобокс, заголовки, форматированный текст, таблицы, изображения.

import {
  Document, Packer, Paragraph, TextRun, HeadingLevel, AlignmentType,
  Table, TableRow, TableCell, WidthType, BorderStyle, ImageRun, ShadingType,
} from "docx";
import type { Block, InfoboxFieldData } from "@/lib/types";

interface ExportInput {
  name: string;
  excerpt?: string;
  infobox: InfoboxFieldData[];
  blocks: Block[];
  authorName: string;
  sectionTitle?: string;
}

const CALLOUT_BG: Record<string, string> = {
  info: "E8F0FE",
  warning: "FFF4E5",
  note: "E8F8F0",
  lore: "F3E8FF",
};

const CALLOUT_LABEL: Record<string, string> = {
  info: "Информация",
  warning: "Внимание",
  note: "Заметка",
  lore: "Лор",
};

function toRuns(text: unknown): TextRun[] {
  if (typeof text === "string") {
    return text.split("\n").flatMap((line, i, arr) => {
      const runs = [new TextRun({ text: line })];
      if (i < arr.length - 1) runs.push(new TextRun({ break: 1 }));
      return runs;
    });
  }
  if (Array.isArray(text)) {
    return (text as { text?: string; bold?: boolean; italic?: boolean; strike?: boolean; color?: string; sup?: boolean; sub?: boolean }[]).map(
      (seg) => new TextRun({ text: seg.text ?? "", bold: seg.bold, italics: seg.italic, strike: seg.strike, color: seg.color ? seg.color.replace("#", "") : undefined, superScript: seg.sup, subScript: seg.sub }),
    );
  }
  return [new TextRun({ text: String(text ?? "") })];
}

function alignmentOf(a?: string): (typeof AlignmentType)[keyof typeof AlignmentType] {
  switch (a) {
    case "center": return AlignmentType.CENTER;
    case "right": return AlignmentType.RIGHT;
    case "justify": return AlignmentType.JUSTIFIED;
    default: return AlignmentType.LEFT;
  }
}

function headingLevelOf(t: string): (typeof HeadingLevel)[keyof typeof HeadingLevel] {
  switch (t) {
    case "h1": return HeadingLevel.HEADING_1;
    case "h2": return HeadingLevel.HEADING_2;
    case "h3": return HeadingLevel.HEADING_3;
    default: return HeadingLevel.HEADING_4;
  }
}

function base64ToBuffer(dataUrl: string): { data: Buffer; ext: string } | null {
  const m = dataUrl.match(/^data:(image\/(\w+));base64,(.+)$/);
  if (!m) return null;
  return { data: Buffer.from(m[3], "base64"), ext: m[2] };
}

function blockToDocxChildren(block: Block): (Paragraph | Table)[] {
  const d = block.data;
  switch (block.type) {
    case "h1": case "h2": case "h3":
      return [new Paragraph({ heading: headingLevelOf(block.type), alignment: alignmentOf(d.align), children: toRuns(d.text) })];
    case "paragraph":
      return [new Paragraph({ alignment: alignmentOf(d.align), children: toRuns(d.text) })];
    case "quote":
      return [new Paragraph({ alignment: alignmentOf(d.align), indent: { left: 720 }, spacing: { before: 120, after: 120 }, border: { left: { style: BorderStyle.SINGLE, size: 24, color: "888888", space: 12 } }, children: toRuns(d.text) })];
    case "divider":
      return [new Paragraph({ border: { bottom: { style: BorderStyle.SINGLE, size: 6, color: "CCCCCC", space: 1 } }, children: [] })];
    case "callout": {
      const bg = CALLOUT_BG[d.calloutType ?? "info"] ?? "F0F0F0";
      const label = CALLOUT_LABEL[d.calloutType ?? "info"] ?? "Блок";
      return [new Paragraph({ shading: { type: ShadingType.SOLID, color: bg, fill: bg }, border: { left: { style: BorderStyle.SINGLE, size: 24, color: "888888", space: 8 } }, spacing: { before: 120, after: 120 }, children: [new TextRun({ text: `${d.icon ?? ""} ${label}: `, bold: true }), ...toRuns(d.text)] })];
    }
    case "bulletList":
      return (d.items ?? []).map((item) => new Paragraph({ bullet: { level: 0 }, children: toRuns(item) }));
    case "numberedList":
      return (d.items ?? []).map((item) => new Paragraph({ numbering: { reference: "default-numbering", level: 0 }, children: toRuns(item) }));
    case "image": {
      const img = d.src ? base64ToBuffer(d.src) : null;
      if (!img) return [new Paragraph({ children: [new TextRun({ text: "[изображение]", italics: true })] })];
      const width = Math.round(((d.width ?? 50) / 100) * 500);
      const height = Math.round(width * 0.75);
      const children: Paragraph[] = [new Paragraph({ alignment: AlignmentType.CENTER, children: [new ImageRun({ data: img.data, transformation: { width, height }, type: img.ext as "png" | "jpg" | "jpeg" | "gif" | "bmp" })] })];
      if (d.caption) children.push(new Paragraph({ alignment: AlignmentType.CENTER, children: [new TextRun({ text: d.caption, italics: true, size: 18, color: "666666" })] }));
      return children;
    }
    case "table": {
      const headers = d.headers ?? [];
      const rows = d.rows ?? [];
      const headerRow = new TableRow({ children: headers.map((h) => new TableCell({ shading: { type: ShadingType.SOLID, color: "F0F0F0", fill: "F0F0F0" }, children: [new Paragraph({ children: [new TextRun({ text: h, bold: true })] })] })) });
      const dataRows = rows.map((r) => new TableRow({ children: r.map((c) => new TableCell({ children: [new Paragraph({ children: toRuns(c) })] })) }));
      return [new Table({ width: { size: 100, type: WidthType.PERCENTAGE }, rows: [headerRow, ...dataRows] })];
    }
    case "code":
      return [new Paragraph({ shading: { type: ShadingType.SOLID, color: "F5F5F5", fill: "F5F5F5" }, children: [new TextRun({ text: String(d.text ?? ""), font: "Consolas", size: 18 })] })];
    case "spoiler": case "toggleItem": {
      const out: (Paragraph | Table)[] = [new Paragraph({ children: [new TextRun({ text: "▶ ", bold: true }), new TextRun({ text: d.summary ?? "Скрытый текст", bold: true, italics: true })] })];
      if (Array.isArray(d.content)) for (const inner of d.content) out.push(...blockToDocxChildren(inner));
      return out;
    }
    case "columns": {
      const cols = d.columns ?? [];
      if (cols.length === 0) return [];
      const out: (Paragraph | Table)[] = [];
      cols.forEach((col, idx) => { if (idx > 0) out.push(new Paragraph({ children: [new TextRun({ text: "│", color: "AAAAAA" })] })); for (const inner of col) out.push(...blockToDocxChildren(inner)); });
      return out;
    }
    case "embed": {
      const url = d.embedUrl ?? "";
      const label = d.embedType === "youtube" ? "YouTube" : d.embedType === "vimeo" ? "Vimeo" : d.embedType === "spotify" ? "Spotify" : d.embedType === "soundcloud" ? "SoundCloud" : "Внешний ресурс";
      return [new Paragraph({ alignment: AlignmentType.CENTER, shading: { type: ShadingType.SOLID, color: "F0F0F0", fill: "F0F0F0" }, children: [new TextRun({ text: `[${label}] `, bold: true, color: "666666" }), new TextRun({ text: url, color: "0563C1", underline: {} })] })];
    }
    case "gallery": {
      const imgs = d.images ?? [];
      const out: Paragraph[] = [];
      for (const img of imgs) {
        const decoded = img.src ? base64ToBuffer(img.src) : null;
        if (decoded) out.push(new Paragraph({ alignment: AlignmentType.CENTER, children: [new ImageRun({ data: decoded.data, transformation: { width: 300, height: 225 }, type: decoded.ext as "png" | "jpg" | "jpeg" | "gif" | "bmp" })] }));
        if (img.caption) out.push(new Paragraph({ alignment: AlignmentType.CENTER, children: [new TextRun({ text: img.caption, italics: true, size: 18, color: "666666" })] }));
      }
      return out;
    }
    default: return [new Paragraph({ children: toRuns(d.text) })];
  }
}

export async function buildDocx(input: ExportInput): Promise<Buffer> {
  const children: (Paragraph | Table)[] = [];
  children.push(new Paragraph({ heading: HeadingLevel.TITLE, alignment: AlignmentType.CENTER, children: [new TextRun({ text: input.name, bold: true })] }));
  if (input.sectionTitle) children.push(new Paragraph({ alignment: AlignmentType.CENTER, children: [new TextRun({ text: `Раздел: ${input.sectionTitle}`, italics: true, color: "666666" })] }));
  if (input.excerpt) children.push(new Paragraph({ alignment: AlignmentType.CENTER, children: [new TextRun({ text: input.excerpt, italics: true, color: "555555" })] }));
  if (input.infobox.length > 0) {
    children.push(new Paragraph({ heading: HeadingLevel.HEADING_2, children: [new TextRun({ text: "Досье" })] }));
    const rows = input.infobox.map((f) => new TableRow({ children: [new TableCell({ width: { size: 35, type: WidthType.PERCENTAGE }, shading: { type: ShadingType.SOLID, color: "F0F0F0", fill: "F0F0F0" }, children: [new Paragraph({ children: [new TextRun({ text: f.label, bold: true })] })] }), new TableCell({ width: { size: 65, type: WidthType.PERCENTAGE }, children: [new Paragraph({ children: renderInfoboxValue(f) })] })] }));
    children.push(new Table({ width: { size: 100, type: WidthType.PERCENTAGE }, rows }));
    children.push(new Paragraph({ children: [] }));
  }
  for (const b of input.blocks) children.push(...blockToDocxChildren(b));
  const doc = new Document({ creator: input.authorName, title: input.name, description: input.excerpt ?? "", numbering: { config: [{ reference: "default-numbering", levels: [{ level: 0, format: "decimal", text: "%1.", alignment: AlignmentType.START, style: { paragraph: { indent: { left: 720, hanging: 360 } } } }] }] }, sections: [{ properties: {}, children }] });
  return Packer.toBuffer(doc);
}

function renderInfoboxValue(f: InfoboxFieldData): TextRun[] {
  if (f.isSpoiler) return [new TextRun({ text: "[скрыто — спойлер]", italics: true, color: "888888" })];
  if (f.fieldType === "progress") {
    const pct = f.numValue ?? 0;
    const filled = Math.round(pct / 5);
    const bar = "█".repeat(filled) + "░".repeat(20 - filled);
    return [new TextRun({ text: `${bar} ${pct}%`, font: "Consolas", size: 18 })];
  }
  if (f.fieldType === "link") return [new TextRun({ text: f.value ?? "", color: "0563C1", underline: {} })];
  return [new TextRun({ text: f.value ?? "—" })];
}
