// Типы данных блоков и инфобокса.
export type BlockType = "h1" | "h2" | "h3" | "paragraph" | "quote" | "callout" | "spoiler" | "divider" | "image" | "table" | "code" | "bulletList" | "numberedList" | "toggleItem" | "columns" | "embed" | "gallery";

export interface RichText {
  text: string;
  bold?: boolean; italic?: boolean; strike?: boolean;
  color?: string; highlight?: string;
  font?: string; sup?: boolean; sub?: boolean; link?: string;
}

export interface BlockData {
  text?: RichText[] | string;
  level?: 1 | 2 | 3;
  align?: "left" | "center" | "right" | "justify";
  color?: string;
  calloutType?: "info" | "warning" | "note" | "lore";
  icon?: string;
  summary?: string;
  content?: BlockData[];
  src?: string; caption?: string; width?: number; float?: "left" | "right" | "center" | "none";
  headers?: string[]; rows?: string[][];
  language?: string;
  items?: string[];
  columnCount?: 2 | 3; columns?: BlockData[][];
  embedUrl?: string; embedType?: "youtube" | "vimeo" | "spotify" | "soundcloud" | "generic";
  images?: { src: string; caption?: string }[];
}

export interface Block { id: string; type: BlockType; data: BlockData }

export type InfoboxFieldType = "text" | "longtext" | "link" | "image" | "date" | "progress";
export interface InfoboxFieldData { id: string; label: string; fieldType: InfoboxFieldType; value?: string; numValue?: number; isSpoiler?: boolean; group?: string }

export interface CharacterDocument { name: string; excerpt?: string; type: string; blocks: Block[]; infobox: InfoboxFieldData[]; tags: string[] }

export interface SectionBackup {
  author: { nickname: string; slug: string; bio?: string; avatar?: string };
  theme: unknown; header: unknown;
  tags: { name: string; color: string }[];
  characters: { name: string; slug: string; type: string; status: string; excerpt?: string; pageBg?: string; pageAccent?: string; pageWidth?: string; blocks: Block[]; infobox: InfoboxFieldData[]; tags: string[] }[];
  exportedAt: string; version: 1;
}
