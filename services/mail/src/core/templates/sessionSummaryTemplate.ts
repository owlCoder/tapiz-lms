import { LIGHT } from "../colors";
import {
  emailContentClose,
  emailContentOpen,
  emailDocumentClose,
  emailDocumentOpen,
  emailFooter,
  emailHeader,
} from "../emailLayout";

export function sessionSummaryTemplate(
  subjectName: string,
  sessionNumber: number,
  sessionType: string,
  presentCount: number,
  absentCount: number,
  totalEnrolled: number,
  appName = "Tapiz",
): string {
  const attendanceRate = totalEnrolled > 0 ? Math.round((presentCount / totalEnrolled) * 100) : 0;
  const rateColor = attendanceRate >= 70 ? LIGHT.success : attendanceRate >= 50 ? LIGHT.warning : LIGHT.danger;

  const statCard = (value: number, label: string, color: string) => /* html */ `
    <td style="padding:4px;width:33.33%;">
      <div style="background:${LIGHT.bgSurfaceMuted};border:1px solid ${LIGHT.border};border-radius:12px;padding:14px 10px;text-align:center;">
        <div style="font-size:28px;font-weight:700;font-family:'SF Mono','Fira Code',monospace;color:${color};">${value}</div>
        <div style="font-size:10px;color:${LIGHT.textMuted};margin-top:4px;text-transform:uppercase;letter-spacing:0.06em;">${label}</div>
      </div>
    </td>`;

  return (
    emailDocumentOpen(`Izveštaj termina · ${appName}`) +
    emailHeader(`<span style="color:${LIGHT.primary};">${appName}</span> · Izveštaj prisustva`, "Termin završen") +
    emailContentOpen() +
    /* html */ `
      <div style="font-size:10px;color:${LIGHT.primary};font-weight:700;text-transform:uppercase;letter-spacing:0.08em;margin-bottom:4px;">Predmet</div>
      <div style="font-size:18px;font-weight:700;color:${LIGHT.textPrimary};margin-bottom:4px;">${subjectName}</div>
      <div style="font-size:13px;color:${LIGHT.textMuted};margin-bottom:24px;">Termin ${sessionNumber} &nbsp;·&nbsp; ${sessionType}</div>

      <table style="width:100%;border-collapse:collapse;margin:20px 0;">
        <tr>
          ${statCard(presentCount, "Prisutnih", LIGHT.success)}
          ${statCard(absentCount, "Odsutnih", LIGHT.danger)}
          ${statCard(totalEnrolled, "Upisanih", LIGHT.primary)}
        </tr>
      </table>

      <div style="margin:16px 0 8px;">
        <table style="width:100%;border-collapse:collapse;margin-bottom:6px;">
          <tr>
            <td style="font-size:11px;color:${LIGHT.textMuted};text-align:left;">Stopa prisustva</td>
            <td style="font-size:11px;font-weight:700;color:${rateColor};text-align:right;">${attendanceRate}%</td>
          </tr>
        </table>
        <div style="height:6px;border-radius:999px;background:${LIGHT.bgSurfaceMuted};overflow:hidden;">
          <div style="height:100%;border-radius:999px;background:${rateColor};width:${attendanceRate}%;"></div>
        </div>
      </div>
    ` +
    emailContentClose() +
    emailFooter(appName) +
    emailDocumentClose()
  );
}
