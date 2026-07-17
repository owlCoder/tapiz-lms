import { emailBaseStyles, emailFooter } from "../emailLayout";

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
  const rateVar = attendanceRate >= 70 ? "var(--success)" : attendanceRate >= 50 ? "var(--warning)" : "var(--danger)";

  return /* html */ `<!DOCTYPE html>
<html>
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Izveštaj termina · ${appName}</title>
  <style>
    ${emailBaseStyles()}

    .subject-label { font-size: 10px; color: var(--primary); font-weight: 700; text-transform: uppercase; letter-spacing: 0.08em; margin-bottom: 4px; }
    .subject-name { font-size: 18px; font-weight: 700; color: var(--text-primary); margin-bottom: 4px; }
    .session-meta { font-size: 13px; color: var(--text-muted); margin-bottom: 24px; }
    .stats-grid {
      display: grid;
      grid-template-columns: 1fr 1fr 1fr;
      gap: 10px;
      margin: 20px 0;
    }
    .stat-card {
      background: var(--bg-surface-muted);
      border: 1px solid var(--border);
      border-radius: 12px;
      padding: 14px 10px;
      text-align: center;
    }
    .stat-value { font-size: 28px; font-weight: 700; font-family: 'SF Mono', 'Fira Code', monospace; }
    .stat-label { font-size: 10px; color: var(--text-muted); margin-top: 4px; text-transform: uppercase; letter-spacing: 0.06em; }
    .stat-present .stat-value { color: var(--success); }
    .stat-absent  .stat-value { color: var(--danger); }
    .stat-total   .stat-value { color: var(--primary); }
    .rate-bar-wrapper { margin: 16px 0 8px; }
    .rate-bar-label { display: flex; justify-content: space-between; font-size: 11px; color: var(--text-muted); margin-bottom: 6px; }
    .rate-bar-track { height: 6px; border-radius: 999px; background: var(--bg-surface-muted); overflow: hidden; }
    .rate-bar-fill { height: 100%; border-radius: 999px; background: ${rateVar}; width: ${attendanceRate}%; }
    @media (max-width: 480px) {
      .stats-grid { grid-template-columns: 1fr 1fr; }
      .stat-total { grid-column: 1 / -1; }
    }
  </style>
</head>
<body>
  <div class="container">
    <div class="header">
      <h2><span>${appName}</span> · Izveštaj prisustva</h2>
      <div class="badge">Termin završen</div>
    </div>
    <div class="content">
      <div class="subject-label">Predmet</div>
      <div class="subject-name">${subjectName}</div>
      <div class="session-meta">Termin ${sessionNumber} &nbsp;·&nbsp; ${sessionType}</div>

      <div class="stats-grid">
        <div class="stat-card stat-present">
          <div class="stat-value">${presentCount}</div>
          <div class="stat-label">Prisutnih</div>
        </div>
        <div class="stat-card stat-absent">
          <div class="stat-value">${absentCount}</div>
          <div class="stat-label">Odsutnih</div>
        </div>
        <div class="stat-card stat-total">
          <div class="stat-value">${totalEnrolled}</div>
          <div class="stat-label">Upisanih</div>
        </div>
      </div>

      <div class="rate-bar-wrapper">
        <div class="rate-bar-label">
          <span>Stopa prisustva</span>
          <span style="font-weight:700; color:${rateVar}">${attendanceRate}%</span>
        </div>
        <div class="rate-bar-track">
          <div class="rate-bar-fill"></div>
        </div>
      </div>
    </div>
    ${emailFooter(appName)}
  </div>
</body>
</html>`;
}
