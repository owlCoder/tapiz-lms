import { jsPDF } from "jspdf";
import autoTable from "jspdf-autotable";
import { C } from "../core/colors";
import { drawFooter, drawHeaderBrand, registerFonts, FONT } from "../helpers/pdf";
import { formatDate } from "../helpers/text";
import type { InvoiceBody } from "../schemas/invoice.schema";

/** Datum u RS formatu (19.06.2026.); prazno → "—". */
function fmtDate(iso: string | null): string {
  return iso ? formatDate(iso) : "—";
}

const DOC_TITLES: Record<InvoiceBody["docType"], string> = {
  avans: "AVANSNI RAČUN / PREDRAČUN",
  final: "RAČUN",
  credit: "KNJIŽNO ODOBRENJE",
};

// Money formatter mora da se slaže sa rest-api `shared/money.ts` formatMinor
// (RS lokalizacija: `.` hiljade, `,` decimale). Float ulazi tek ovde, pri prikazu.
function fmtMinor(minorValue: number, currency: string): string {
  const negative = minorValue < 0;
  const abs = Math.abs(minorValue);
  const major = Math.floor(abs / 100);
  const frac = abs % 100;
  const majorStr = major.toLocaleString("de-DE");
  return `${negative ? "-" : ""}${majorStr},${String(frac).padStart(2, "0")} ${currency}`;
}

function fmtPct(bps: number): string {
  return `${(bps / 100).toLocaleString("de-DE")}%`;
}

export function generateInvoicePdf(body: InvoiceBody): Uint8Array {
  const { seller, buyer, currency } = body;
  const doc = new jsPDF({ orientation: "portrait", unit: "mm", format: "a4" });
  registerFonts(doc);
  const pageW = doc.internal.pageSize.getWidth();
  const margin = 16;
  const docTitle = DOC_TITLES[body.docType];

  // ── Logo dobavljača (Tapiz LMS) gore levo — levi rub poravnat sa naslovom.
  // drawHeaderBrand crta desno-poravnato do rightX, a ukupna širina brenda je ~34mm.
  drawHeaderBrand(doc, margin + 34, 14, "LMS");

  // ── Naslov + broj/datumi (gore desno) ──────────────────────────────
  doc.setFont(FONT, "bold");
  doc.setFontSize(18);
  doc.setTextColor(...C.gray900);
  doc.text(docTitle, margin, 29);

  doc.setFontSize(9.5);
  doc.setFont(FONT, "normal");
  doc.setTextColor(...C.gray700);
  const metaX = pageW - margin;       // desni rub vrednosti
  const metaLabelX = metaX - 32;      // desni rub labele (labela je desno-poravnata, sa razmakom do vrednosti)
  const meta: Array<[string, string]> = [
    ["Broj", body.number ?? "—"],
    ["Datum izdavanja", fmtDate(body.issueDate)],
    ["Datum prometa", fmtDate(body.supplyDate)],
    ["Valuta plaćanja", fmtDate(body.dueDate)],
  ];
  let metaY = 16;
  for (const [label, value] of meta) {
    doc.setFont(FONT, "normal");
    doc.setTextColor(...C.gray600);
    doc.text(`${label}:`, metaLabelX, metaY, { align: "right" });
    doc.setFont(FONT, "bold");
    doc.setTextColor(...C.gray900);
    doc.text(value, metaX, metaY, { align: "right" });
    metaY += 5;
  }

  // ── Prodavac / Kupac blokovi ───────────────────────────────────────
  const blockY = 44;
  const drawParty = (x: number, title: string, lines: string[]) => {
    doc.setFont(FONT, "bold");
    doc.setFontSize(9);
    doc.setTextColor(...C.primary700);
    doc.text(title, x, blockY);
    doc.setFont(FONT, "normal");
    doc.setFontSize(9.5);
    doc.setTextColor(...C.gray800);
    let y = blockY + 6;
    for (const line of lines) {
      if (!line) continue;
      doc.text(line, x, y);
      y += 5;
    }
  };

  drawParty(margin, "PRODAVAC", [
    seller.legalName,
    seller.address,
    [seller.city, seller.country].filter(Boolean).join(", "),
    `PIB: ${seller.pib}`,
    seller.vatId ? `PDV: ${seller.vatId}` : "",
    seller.registrationNo ? `Matični broj: ${seller.registrationNo}` : "",
    seller.email ?? "",
  ]);

  drawParty(pageW / 2 + 4, "KUPAC", [
    buyer.legalName ?? buyer.name ?? "",
    buyer.address ?? "",
    [buyer.city, buyer.country].filter(Boolean).join(", "),
    buyer.pib ? `PIB: ${buyer.pib}` : "",
    buyer.vatId ? `PDV: ${buyer.vatId}` : "",
    buyer.registrationNo ? `Matični broj: ${buyer.registrationNo}` : "",
    buyer.email ?? "",
  ]);

  // ── Tabela stavki (novac desno poravnat, sa hiljadama) ─────────────
  const head = [["#", "Opis", "Kol.", "Jed. cena", "Osnovica", "PDV", "PDV iznos", "Ukupno"]];
  const rows = body.lines.map((l, i) => [
    String(i + 1),
    l.description,
    String(l.quantity),
    fmtMinor(l.unitPriceMinor, currency),
    fmtMinor(l.lineSubtotalMinor, currency),
    fmtPct(l.vatRateBps),
    fmtMinor(l.lineVatMinor, currency),
    fmtMinor(l.lineTotalMinor, currency),
  ]);

  autoTable(doc, {
    startY: 86,
    head,
    body: rows,
    theme: "grid",
    styles: { font: FONT, fontSize: 8.5, cellPadding: 2, textColor: C.gray800 as [number, number, number] },
    headStyles: { font: FONT, fontStyle: "bold", fillColor: C.primary400 as [number, number, number], textColor: [255, 255, 255], halign: "center" },
    columnStyles: {
      0: { halign: "center", cellWidth: 8 },
      2: { halign: "center", cellWidth: 12 },
      3: { halign: "right" },
      4: { halign: "right" },
      5: { halign: "center", cellWidth: 14 },
      6: { halign: "right" },
      7: { halign: "right" },
    },
    margin: { left: margin, right: margin },
  });

  // ── Ukupni iznosi (desno) ──────────────────────────────────────────
  // Labela je desno-poravnata do `labelRightX`, vrednost desno-poravnata do
  // `totalsX`; između njih je fiksni razmak (gap) da se nikad ne dodiruju,
  // bez obzira na dužinu iznosa ili veličinu fonta (bold "ZA UPLATU").
  const afterTable = (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 8;
  const totalsX = pageW - margin;
  const valueColW = 38;               // širina kolone vrednosti
  const valueLeftX = totalsX - valueColW;
  const labelRightX = valueLeftX - 4; // desni rub labele, sa 4mm razmaka do vrednosti
  const blockLeftX = totalsX - 70;    // levi rub linije/bloka
  const totalRow = (label: string, value: string, bold = false) => {
    doc.setFont(FONT, bold ? "bold" : "normal");
    doc.setTextColor(...(bold ? C.gray900 : C.gray700));
    doc.text(label, labelRightX, totalsY, { align: "right" });
    doc.text(value, totalsX, totalsY, { align: "right" });
  };
  let totalsY = afterTable;
  doc.setFontSize(10);
  totalRow("Osnovica:", fmtMinor(body.totals.subtotalMinor, currency)); totalsY += 6;
  totalRow(`PDV (${fmtPct(body.totals.vatRateBps)}):`, fmtMinor(body.totals.vatMinor, currency)); totalsY += 7;
  doc.setDrawColor(...C.gray400);
  doc.line(blockLeftX, totalsY - 4, totalsX, totalsY - 4);
  doc.setFontSize(12);
  totalRow("ZA UPLATU:", fmtMinor(body.totals.totalMinor, currency), true);

  // ── Instrukcije plaćanja ───────────────────────────────────────────
  const payStartY = totalsY + 14;
  let payY = payStartY;
  doc.setFontSize(9);
  doc.setFont(FONT, "bold");
  doc.setTextColor(...C.primary700);
  doc.text("INSTRUKCIJE ZA PLAĆANJE", margin, payY);
  payY += 6;
  doc.setFont(FONT, "normal");
  doc.setTextColor(...C.gray800);
  doc.text(`Žiro račun: ${seller.bankAccount}`, margin, payY); payY += 5;
  if (body.number) {
    const model = seller.paymentModel ?? "97";
    doc.text(`Poziv na broj (model ${model}): ${body.number}`, margin, payY); payY += 5;
  }
  if (body.dueDate) { doc.text(`Rok plaćanja: ${fmtDate(body.dueDate)}`, margin, payY); payY += 5; }

  // ── IPS QR (samo konačan račun) ────────────────────────────────────
  if (body.qrImage) {
    const qrSz = 30;
    const qrX = pageW - margin - qrSz;
    doc.addImage(body.qrImage, "PNG", qrX, payStartY - 2, qrSz, qrSz);
    doc.setFontSize(7);
    doc.setFont(FONT, "normal");
    doc.setTextColor(...C.gray500);
    doc.text("Skenirajte za plaćanje (IPS)", qrX + qrSz / 2, payStartY + qrSz + 1, { align: "center" });
  }

  // ── Napomena za avansni račun / predračun ──────────────────────────
  if (body.docType === "avans") {
    payY += 4;
    doc.setTextColor(...C.gray600);
    doc.setFontSize(8);
    const note = "Napomena: Ovo je avansni račun (predračun) i ne predstavlja osnov za "
      + "odbitak prethodnog PDV-a. Konačan račun se izdaje po izvršenoj uplati.";
    const wrapped = doc.splitTextToSize(note, pageW - margin * 2);
    doc.text(wrapped, margin, payY);
    payY += wrapped.length * 4;
  }

  if (body.notes) {
    payY += 3;
    doc.setTextColor(...C.gray600);
    doc.setFontSize(8.5);
    const wrapped = doc.splitTextToSize(body.notes, pageW - margin * 2);
    doc.text(wrapped, margin, payY);
  }

  drawFooter(doc, seller.name);
  return new Uint8Array(doc.output("arraybuffer"));
}
