import { useCallback } from "react";
import type { AttendanceStats, AttendanceMatrix, Subject } from "../types";
import type { Attendance } from "../models/Attendance";

// Dynamically load jsPDF + autotable from CDN if not already loaded
async function loadJsPDF(): Promise<any> {
  if ((window as any).jspdf?.jsPDF) return (window as any).jspdf.jsPDF;

  await new Promise<void>((resolve, reject) => {
    const script = document.createElement("script");
    script.src = "https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.1/jspdf.umd.min.js";
    script.onload = () => resolve();
    script.onerror = reject;
    document.head.appendChild(script);
  });

  await new Promise<void>((resolve, reject) => {
    const script = document.createElement("script");
    script.src = "https://cdnjs.cloudflare.com/ajax/libs/jspdf-autotable/3.8.2/jspdf.plugin.autotable.min.js";
    script.onload = () => resolve();
    script.onerror = reject;
    document.head.appendChild(script);
  });

  return (window as any).jspdf.jsPDF;
}

function formatDate(iso: string) {
  return new Date(iso).toLocaleDateString("sr-RS", { day: "2-digit", month: "2-digit", year: "numeric" });
}

function formatDateTime(iso: string) {
  const d = new Date(iso);
  return `${d.toLocaleDateString("sr-RS", { day: "2-digit", month: "2-digit", year: "numeric" })} ${d.toLocaleTimeString("sr-RS", { hour: "2-digit", minute: "2-digit" })}`;
}

// Normalize Serbian Latin characters to ASCII equivalents for jsPDF compatibility
function srl(text: string): string {
  return text
    .replace(/š/g, "s").replace(/Š/g, "S")
    .replace(/đ/g, "dj").replace(/Đ/g, "Dj")
    .replace(/č/g, "c").replace(/Č/g, "C")
    .replace(/ć/g, "c").replace(/Ć/g, "C")
    .replace(/ž/g, "z").replace(/Ž/g, "Z");
}

export function usePdfExport() {
  const exportStats = useCallback(async (
    stats: AttendanceStats,
    matrix: AttendanceMatrix | null,
    subject: Subject,
  ) => {
    try {
      const JsPDF = await loadJsPDF();
      const doc = new JsPDF({ orientation: "portrait", unit: "mm", format: "a4" });
      const autoTable = (doc as any).autoTable.bind(doc);

      const primaryColor: [number, number, number] = [23, 94, 141];
      const pageW = doc.internal.pageSize.getWidth();

      // Header
      doc.setFillColor(...primaryColor);
      doc.rect(0, 0, pageW, 28, "F");
      doc.setTextColor(255, 255, 255);
      doc.setFontSize(16);
      doc.setFont("helvetica", "bold");
      doc.text(srl("Statistike prisustva"), 14, 13);
      doc.setFontSize(10);
      doc.setFont("helvetica", "normal");
      doc.text(srl(`${subject.name} (${subject.code})`), 14, 21);
      doc.setTextColor(0, 0, 0);

      // Generated date
      doc.setFontSize(8);
      doc.setTextColor(120, 120, 120);
      doc.text(srl(`Generisano: ${formatDate(new Date().toISOString())}`), pageW - 14, 8, { align: "right" });
      doc.setTextColor(0, 0, 0);

      let y = 36;

      // KPI summary
      const attendanceRequired = 100 - subject.absenceThreshold;
      const avgPct = stats.totalSessions > 0 && stats.perStudent.length > 0
        ? Math.round(stats.perStudent.reduce((s, st) => s + parseInt(st.count), 0) / stats.perStudent.length / stats.totalSessions * 100)
        : 0;
      const passing = stats.perStudent.filter((s) => Math.round(parseInt(s.count) / stats.totalSessions * 100) >= attendanceRequired).length;

      doc.setFontSize(10);
      doc.setFont("helvetica", "bold");
      doc.text(srl("Pregled"), 14, y); y += 6;
      doc.setFont("helvetica", "normal");
      doc.setFontSize(9);

      autoTable({
        startY: y,
        head: [[srl("Metrika"), srl("Vrednost")]],
        body: [
          [srl("Upisanih studenata"), matrix?.enrolledCount ?? stats.totalStudents],
          [srl("Termina odrzano"), stats.totalSessions],
          [srl("Ukupno prisustva"), stats.totalAttendances],
          [srl("Prosecno prisustvo"), `${avgPct}%`],
          [srl(`Ispunili normu (${attendanceRequired}%)`), `${passing} od ${stats.perStudent.length}`],
          [srl("Prag izostanaka"), `${subject.absenceThreshold}%`],
        ],
        theme: "striped",
        headStyles: { fillColor: primaryColor, textColor: 255, fontSize: 9 },
        bodyStyles: { fontSize: 9 },
        columnStyles: { 0: { fontStyle: "bold", cellWidth: 80 }, 1: { cellWidth: 50 } },
        margin: { left: 14, right: 14 },
      });
      y = (doc as any).lastAutoTable.finalY + 10;

      // Per-session attendance
      if (stats.perSession.length > 0) {
        doc.setFontSize(10);
        doc.setFont("helvetica", "bold");
        doc.text(srl("Prisustvo po terminu"), 14, y); y += 4;

        autoTable({
          startY: y,
          head: [[srl("Termin"), srl("Prisutnih"), "%"]],
          body: stats.perSession.map((s) => [
            srl(`Termin ${s.sessionNumber}`),
            s.count,
            `${stats.totalStudents > 0 ? Math.round(parseInt(s.count) / stats.totalStudents * 100) : 0}%`,
          ]),
          theme: "striped",
          headStyles: { fillColor: primaryColor, textColor: 255, fontSize: 9 },
          bodyStyles: { fontSize: 9 },
          margin: { left: 14, right: 14 },
        });
        y = (doc as any).lastAutoTable.finalY + 10;
      }

      // Per-student
      if (stats.perStudent.length > 0) {
        if (y > 240) { doc.addPage(); y = 14; }
        doc.setFontSize(10);
        doc.setFont("helvetica", "bold");
        doc.text(srl("Prisustvo po studentu"), 14, y); y += 4;

        autoTable({
          startY: y,
          head: [[srl("Student"), srl("Indeks"), srl("Prisustvo"), "%", "Status"]],
          body: stats.perStudent.map((s) => {
            const pct = stats.totalSessions > 0 ? Math.round(parseInt(s.count) / stats.totalSessions * 100) : 0;
            return [
              srl(`${s.lastName} ${s.firstName}`),
              `${s.smer} ${s.indexNumber}/${s.enrollmentYear}`,
              `${s.count}/${stats.totalSessions}`,
              `${pct}%`,
              pct >= attendanceRequired ? "Ispunjeno" : "Nije ispunjeno",
            ];
          }),
          theme: "striped",
          headStyles: { fillColor: primaryColor, textColor: 255, fontSize: 9 },
          bodyStyles: { fontSize: 9 },
          didParseCell: (data: any) => {
            if (data.column.index === 4 && data.section === "body") {
              data.cell.styles.textColor = data.cell.text[0]?.startsWith("Ispunjeno") ? [22, 163, 74] : [239, 68, 68];
            }
          },
          margin: { left: 14, right: 14 },
        });
      }

      // Footer on each page
      const totalPages = (doc.internal as any).getNumberOfPages();
      for (let i = 1; i <= totalPages; i++) {
        doc.setPage(i);
        doc.setFontSize(7);
        doc.setTextColor(160, 160, 160);
        doc.text(srl(`Strana ${i} od ${totalPages} · Evidencija Prisustva`), pageW / 2, 290, { align: "center" });
      }

      doc.save(`statistike_${subject.code}_${new Date().toISOString().slice(0, 10)}.pdf`);
    } catch (err) {
      console.error("PDF export error:", err);
      alert(srl("Greška pri generisanju PDF-a. Pokušajte ponovo."));
    }
  }, []);

  const exportAttendances = useCallback(async (
    attendances: Attendance[],
    subject: Subject,
  ) => {
    try {
      const JsPDF = await loadJsPDF();
      const doc = new JsPDF({ orientation: "portrait", unit: "mm", format: "a4" });
      const autoTable = (doc as any).autoTable.bind(doc);
      const primaryColor: [number, number, number] = [23, 94, 141];
      const pageW = doc.internal.pageSize.getWidth();

      doc.setFillColor(...primaryColor);
      doc.rect(0, 0, pageW, 28, "F");
      doc.setTextColor(255, 255, 255);
      doc.setFontSize(16);
      doc.setFont("helvetica", "bold");
      doc.text(srl("Evidencija prisustva"), 14, 13);
      doc.setFontSize(10);
      doc.setFont("helvetica", "normal");
      doc.text(srl(`${subject.name} (${subject.code})`), 14, 21);
      doc.setTextColor(0, 0, 0);
      doc.setFontSize(8);
      doc.setTextColor(120, 120, 120);
      doc.text(srl(`Generisano: ${formatDate(new Date().toISOString())}  ·  Ukupno: ${attendances.length} zapisa`), pageW - 14, 8, { align: "right" });
      doc.setTextColor(0, 0, 0);

      autoTable({
        startY: 36,
        head: [[srl("Student"), srl("Indeks"), srl("Termin"), srl("Evidentirano")]],
        body: [...attendances]
          .sort((a, b) => a.student.lastName.localeCompare(b.student.lastName))
          .map((a) => [
            srl(`${a.student.lastName} ${a.student.firstName}`),
            `${a.student.smer} ${a.student.indexNumber}/${a.student.enrollmentYear}`,
            `Termin #${a.session.sessionNumber}`,
            formatDateTime(a.recordedAt),
          ]),
        theme: "striped",
        headStyles: { fillColor: primaryColor, textColor: 255, fontSize: 9 },
        bodyStyles: { fontSize: 9 },
        alternateRowStyles: { fillColor: [248, 250, 252] },
        margin: { left: 14, right: 14 },
      });

      const totalPages = (doc.internal as any).getNumberOfPages();
      for (let i = 1; i <= totalPages; i++) {
        doc.setPage(i);
        doc.setFontSize(7);
        doc.setTextColor(160, 160, 160);
        doc.text(srl(`Strana ${i} od ${totalPages} · Evidencija Prisustva`), pageW / 2, 290, { align: "center" });
      }

      doc.save(`prisustva_${subject.code}_${new Date().toISOString().slice(0, 10)}.pdf`);
    } catch (err) {
      console.error("PDF export error:", err);
      alert(srl("Greška pri generisanju PDF-a. Pokušajte ponovo."));
    }
  }, []);

  return { exportStats, exportAttendances };
}
