import type { jsPDF } from "jspdf";
import type { RGB } from "../../core/colors";

export interface TiptapMark { type: string; attrs?: Record<string, unknown> }

export interface TiptapNode {
  type: string;
  attrs?: Record<string, unknown>;
  content?: TiptapNode[];
  marks?: TiptapMark[];
  text?: string;
}

export type Align = "left" | "center" | "right" | "justify";

export interface InlineRun {
  text: string;
  bold: boolean;
  italic: boolean;
  underline: boolean;
  color?: RGB;
  highlight?: RGB;
  fontSize?: number;
  sub?: boolean;
  sup?: boolean;
  /** Absolute href of a `link` mark; makes the run clickable and styles it as a link. */
  href?: string;
}

export type InheritedStyle = Pick<InlineRun, "bold" | "italic" | "underline" | "color" | "fontSize">;

export interface Cursor {
  doc: jsPDF;
  y: number;
  pageW: number;
  pageH: number;
  marginX: number;
}

export interface Token {
  text: string;
  run: InlineRun;
  hardBreak: boolean;
}

export const CONTENT_TOP = 30;
export const CONTENT_BOTTOM = 16;
export const LINE_GAP = 1.4;
export const PARA_GAP = 2.5;
export const INDENT_STEP = 6;
export const PT_TO_MM = 0.3528;
export const PX_TO_PT = 0.75;
export const BODY_SIZE = 10;
export const HEADING_SIZE: Record<number, number> = { 1: 16, 2: 13, 3: 11 };
