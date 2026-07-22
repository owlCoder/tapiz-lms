import { LIGHT } from "../colors";
import {
  emailContentClose,
  emailContentOpen,
  emailDocumentClose,
  emailDocumentOpen,
  emailFooter,
  emailHeader,
} from "../emailLayout";
import type { WeeklyDigestSubjectRow } from "../../models/SendWeeklyDigestBody";

export function weeklyDigestTemplate(
  subjects: WeeklyDigestSubjectRow[],
  appName = "Tapiz",
): string {
  const subjectRow = (s: WeeklyDigestSubjectRow) => {
    const rateColor = s.avgAttendancePct >= 70 ? LIGHT.success : s.avgAttendancePct >= 50 ? LIGHT.warning : LIGHT.danger;
    return /* html */ `
      <tr>
        <td style="padding:10px 0;border-bottom:1px solid ${LIGHT.border};">
          <div style="font-size:14px;font-weight:700;color:${LIGHT.textPrimary};">${s.subjectName}</div>
          <div style="font-size:11px;color:${LIGHT.textMuted};margin-top:2px;">
            ${s.totalSessions} termin(a) ove nedelje
            ${s.studentsAtRiskCount > 0 ? ` &nbsp;·&nbsp; <span style="color:${LIGHT.danger};">${s.studentsAtRiskCount} student(a) pod rizikom</span>` : ""}
          </div>
        </td>
        <td style="padding:10px 0;border-bottom:1px solid ${LIGHT.border};text-align:right;white-space:nowrap;">
          <span style="font-size:16px;font-weight:700;color:${rateColor};">${s.avgAttendancePct}%</span>
        </td>
      </tr>`;
  };

  return (
    emailDocumentOpen(`Nedeljni izveštaj · ${appName}`) +
    emailHeader(`<span style="color:${LIGHT.primary};">${appName}</span> · Nedeljni izveštaj`, "Rezime protekle nedelje") +
    emailContentOpen() +
    /* html */ `
      <div style="font-size:13px;color:${LIGHT.textMuted};margin-bottom:16px;">
        Pregled prisustva po predmetima koje vodite u protekloj nedelji.
      </div>
      <table style="width:100%;border-collapse:collapse;">
        ${subjects.map(subjectRow).join("")}
      </table>
    ` +
    emailContentClose() +
    emailFooter(appName) +
    emailDocumentClose()
  );
}
