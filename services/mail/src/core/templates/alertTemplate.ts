import { emailBaseStyles, emailFooter } from "../emailLayout";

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
    ${emailBaseStyles()}

    .header { border-bottom: 1px solid var(--border); }
    .header h2 span { color: var(--signal); }
    .badge {
      background: var(--signal-soft);
      border-color: color-mix(in srgb, var(--signal) 30%, transparent);
      color: var(--signal);
    }
    .instruction { border-left-color: var(--signal); }
    .title {
      font-size: 15px;
      font-weight: 600;
      color: var(--text-primary);
      background: var(--bg-surface-muted);
      border: 1px solid var(--border);
      border-radius: 8px;
      padding: 14px 16px;
      margin-bottom: 20px;
      word-break: break-word;
    }
    .btn { background: var(--signal); }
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
        ${timesSeen ? `<br /><span style="color:var(--text-muted);font-weight:400;font-size:12px;">Viđeno ${timesSeen}×</span>` : ""}
      </div>
      <div class="btn-wrapper">
        <a href="${issueUrl}" class="btn">Otvori u Sentinel-u</a>
      </div>
    </div>
    ${emailFooter(appName)}
  </div>
</body>
</html>`;
}
