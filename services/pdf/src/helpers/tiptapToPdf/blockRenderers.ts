import autoTable from "jspdf-autotable";
import { C } from "../../core/colors";
import { FONT, tableBodyStyles, tableHeadStyles } from "../pdf";
import { cellText, collectRuns, readAlign, readIndent } from "./style";
import { ensureSpace, renderInline } from "./inlineLayout";
import {
  BODY_SIZE,
  CONTENT_BOTTOM,
  CONTENT_TOP,
  HEADING_SIZE,
  PARA_GAP,
  PT_TO_MM,
  type Cursor,
  type TiptapNode,
} from "./types";

function renderHeading(cur: Cursor, node: TiptapNode): void {
  const level = Math.min(3, Math.max(1, Number(node.attrs?.level ?? 1)));
  const size = HEADING_SIZE[level] ?? BODY_SIZE;
  cur.y += PARA_GAP;
  const indent = readIndent(node);
  const runs = collectRuns(node, { bold: true, italic: false, underline: false });
  renderInline(cur, runs, cur.marginX + indent, cur.pageW - cur.marginX * 2 - indent, size, readAlign(node));
}

function renderParagraph(cur: Cursor, node: TiptapNode, baseIndent = 0): void {
  const runs = collectRuns(node, { bold: false, italic: false, underline: false });
  const indent = baseIndent + readIndent(node);
  if (runs.length === 0) {
    cur.y += BODY_SIZE * PT_TO_MM;
    return;
  }
  renderInline(cur, runs, cur.marginX + indent, cur.pageW - cur.marginX * 2 - indent, BODY_SIZE, readAlign(node));
  cur.y += PARA_GAP;
}

function renderList(cur: Cursor, node: TiptapNode, ordered: boolean): void {
  const items = node.content ?? [];
  items.forEach((item, idx) => {
    const marker = ordered ? `${idx + 1}.` : "•";
    ensureSpace(cur, BODY_SIZE * PT_TO_MM + 1.4);
    cur.doc.setFont(FONT, "normal");
    cur.doc.setFontSize(BODY_SIZE);
    cur.doc.setTextColor(...C.gray900);
    cur.doc.text(marker, cur.marginX + 2, cur.y);
    for (const child of item.content ?? []) {
      if (child.type === "paragraph") renderParagraph(cur, child, 8);
      else renderBlock(cur, child);
    }
  });
}

function renderBlockquote(cur: Cursor, node: TiptapNode): void {
  const startY = cur.y;
  for (const child of node.content ?? []) {
    if (child.type === "paragraph") renderParagraph(cur, child, 6);
    else renderBlock(cur, child);
  }
  cur.doc.setDrawColor(...C.primary);
  cur.doc.setLineWidth(1);
  cur.doc.line(cur.marginX + 1, startY - 3, cur.marginX + 1, cur.y - PARA_GAP);
}

function renderHorizontalRule(cur: Cursor): void {
  ensureSpace(cur, 4);
  cur.y += 1.5;
  cur.doc.setDrawColor(...C.gray300);
  cur.doc.setLineWidth(0.3);
  cur.doc.line(cur.marginX, cur.y, cur.pageW - cur.marginX, cur.y);
  cur.y += 3;
}

function renderTable(cur: Cursor, node: TiptapNode): void {
  const rows = node.content ?? [];
  if (rows.length === 0) return;
  const head: string[][] = [];
  const body: string[][] = [];
  rows.forEach((row, rIdx) => {
    const cells = (row.content ?? []).map(cellText);
    const isHeaderRow = (row.content ?? []).every((c) => c.type === "tableHeader");
    if (isHeaderRow && rIdx === 0) head.push(cells);
    else body.push(cells);
  });

  autoTable(cur.doc, {
    startY: cur.y + 1,
    head: head.length ? head : undefined,
    body,
    theme: "grid",
    styles: { font: FONT, fontSize: 9, cellPadding: 1.8, overflow: "linebreak", textColor: C.gray800 },
    headStyles: tableHeadStyles,
    bodyStyles: tableBodyStyles,
    margin: { left: cur.marginX, right: cur.marginX, top: CONTENT_TOP, bottom: CONTENT_BOTTOM },
  });
  const after = (cur.doc as unknown as { lastAutoTable?: { finalY: number } }).lastAutoTable;
  cur.y = (after?.finalY ?? cur.y) + PARA_GAP;
}

/*
 * Forces the next block onto a fresh page.
 *
 * Skipped when the cursor is already at the top of an empty page, so a break that happens to land
 * on a page boundary (or two in a row) does not emit a blank page.
 */
function renderPageBreak(cur: Cursor): void {
  if (cur.y <= CONTENT_TOP) return;
  cur.doc.addPage();
  cur.y = CONTENT_TOP;
}

export function renderBlock(cur: Cursor, node: TiptapNode): void {
  switch (node.type) {
    case "pageBreak": renderPageBreak(cur); break;
    case "heading": renderHeading(cur, node); break;
    case "paragraph": renderParagraph(cur, node); break;
    case "bulletList": renderList(cur, node, false); break;
    case "orderedList": renderList(cur, node, true); break;
    case "blockquote": renderBlockquote(cur, node); break;
    case "horizontalRule": renderHorizontalRule(cur); break;
    case "table": renderTable(cur, node); break;
    default: break;
  }
}
