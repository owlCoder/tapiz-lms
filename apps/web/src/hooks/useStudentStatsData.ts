import { useMemo } from "react";
import { AttendanceStats } from "../models/attendance/AttendanceStats";
import { Row, SortDir, SortKey } from "../types/StatsRow";

function pct(count: number, total: number) {
  return total > 0 ? Math.round((count / total) * 100) : 0;
}

export function useStudentStatsData(
  stats: AttendanceStats,
  absenceThreshold: number,
  search: string,
  sortKey: SortKey,
  sortDir: SortDir
) {
  return useMemo(() => {
    // Build rows with computed values
    const normalized: Row[] = stats.perStudent.map((s) => {
      const count = Number(s.count);
      const ratio = pct(count, stats.totalSessions);
      const absences = stats.totalSessions - count;

      let status: Row["status"];
      if (absences <= absenceThreshold) {
        status = "Ispunio";
      } else if (absences <= absenceThreshold + 2) {
        status = "Rizik";
      } else {
        status = "Nedovoljno";
      }

      return {
        lastName: s.lastName,
        firstName: s.firstName,
        indexNumber: String(s.indexNumber), // ensure string for filtering
        enrollmentYear: s.enrollmentYear,
        smer: s.smer,
        count,
        ratio,
        absences,
        status,
      };
    });

    // Filter
    const filtered = normalized.filter((s) => {
      const q = search.trim().toLowerCase();
      if (!q) return true;
      return (
        `${s.lastName} ${s.firstName}`.toLowerCase().includes(q) ||
        s.indexNumber.toLowerCase().includes(q)
      );
    });

    // Sort
    const statusOrder: Record<Row["status"], number> = {
      Ispunio: 0,
      Rizik: 1,
      Nedovoljno: 2,
    };
    const sorted = [...filtered].sort((a, b) => {
      let v = 0;
      switch (sortKey) {
        case "student":
          v = `${a.lastName} ${a.firstName}`.localeCompare(
            `${b.lastName} ${b.firstName}`,
            "sr",
            { sensitivity: "base" }
          );
          break;
        case "index": {
          // Convert to number safely; if NaN, default to 0
          const aNum = Number(a.indexNumber) || 0;
          const bNum = Number(b.indexNumber) || 0;
          v = aNum - bNum;
          if (v === 0) {
            v = aNum - bNum;
            if (v === 0) {
              v = a.smer.localeCompare(b.smer, "sr", { sensitivity: "base" });
            }
          }
          break;
        }
        case "count":
          v = a.count - b.count;
          break;
        case "ratio":
          v = a.ratio - b.ratio;
          break;
        case "status":
          v = statusOrder[a.status] - statusOrder[b.status];
          break;
        default:
          v = 0;
      }
      return sortDir === "asc" ? v : -v;
    });

    return sorted;
  }, [stats.perStudent, stats.totalSessions, absenceThreshold, search, sortKey, sortDir]);
}