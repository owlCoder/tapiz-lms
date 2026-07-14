import { HEX } from "../colors";

export function alertTemplate(params: {
  appName: string;
  trigger: string;
  projectName: string;
  issueTitle: string;
  issueUrl: string;
  timesSeen?: number;
}): string {
  const { appName, trigger, projectName, issueTitle, issueUrl, timesSeen } = params;
  return /* html */ `<!DOCTYPE html>
<html>
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${trigger} · ${projectName} · ${appName}</title>
  <style>
    * { margin: 0; padding: 0; box-sizing: border-box; }
    body {
      font-family: 'IBM Plex Sans', 'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif;
      background: #0c0f16;
      margin: 0;
      padding: 32px 20px;
      line-height: 1.5;
      color: #f1f4f9;
    }
    .container {
      max-width: 560px;
      margin: 0 auto;
      background: #11151e;
      border: 1px solid #1d2330;
      overflow: hidden;
    }
    .header {
      background: ${HEX.primary900};
      padding: 28px;
      text-align: center;
      border-bottom: 2px solid #d97706;
    }
    .header h2 { margin: 0; font-size: 20px; font-weight: 600; letter-spacing: -0.3px; color: #f1f4f9; }
    .header h2 span { color: #fbbf24; }
    .badge {
      display: inline-block;
      background: rgba(217, 119, 6, 0.15);
      border: 1px solid rgba(217, 119, 6, 0.3);
      padding: 3px 12px;
      font-size: 10px;
      font-weight: 700;
      color: #fbbf24;
      margin-top: 10px;
      letter-spacing: 0.8px;
      text-transform: uppercase;
    }
    .content { padding: 32px 28px 28px; }
    .instruction {
      color: #aab3c2;
      font-size: 14px;
      margin-bottom: 20px;
      border-left: 2px solid #d97706;
      padding-left: 14px;
    }
    .title {
      font-size: 15px;
      font-weight: 600;
      color: #f1f4f9;
      background: #0c0f16;
      border: 1px solid #1d2330;
      padding: 14px 16px;
      margin-bottom: 20px;
      word-break: break-word;
    }
    .btn-wrapper { text-align: center; margin: 24px 0; }
    .btn {
      display: inline-block;
      background: ${HEX.primary};
      color: #000000 !important;
      text-decoration: none;
      font-size: 14px;
      font-weight: 700;
      padding: 13px 28px;
      letter-spacing: 0.3px;
      text-transform: uppercase;
    }
    .footer {
      text-align: center;
      padding: 0 28px 28px;
      font-size: 11px;
      color: #444c5c;
      border-top: 1px solid #1d2330;
      margin-top: 8px;
      background: #0c0f16;
    }
    .footer p { margin: 8px 0; }
    hr { margin: 14px 0 10px; border: none; height: 1px; background: #1d2330; }
  </style>
</head>
<body>
  <div class="container">
    <div class="header">
      <h2><span>${projectName}</span> · ${trigger}</h2>
      <div class="badge">Tapiz Sentinel</div>
    </div>
    <div class="content">
      <div class="instruction">
        ${appName} je detektovao događaj koji zahteva pažnju u projektu <strong>${projectName}</strong>.
      </div>
      <div class="title">
        ${issueTitle}
        ${timesSeen ? `<br /><span style="color:#6b7686;font-weight:400;font-size:12px;">Viđeno ${timesSeen}×</span>` : ""}
      </div>
      <div class="btn-wrapper">
        <a href="${issueUrl}" class="btn">Otvori u Sentinel-u</a>
      </div>
    </div>
    <div class="footer">
      <p>Automatski generisana poruka · Molimo Vas da ne odgovarate na ovaj e‑mail</p>
      <hr />
      <p>© ${new Date().getFullYear()} ${appName} — Sva prava zadržana.</p>
    </div>
  </div>
</body>
</html>`;
}
