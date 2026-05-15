// src/core/docs.ts
// Drop-in replacement — mount at GET / and GET /api/docs in app.ts

function method(m: string): string {
  return `<span class="method ${m}">${m}</span>`;
}

function auth(role: string): string {
  const cls =
    role === "assistant" ? "auth-assistant"
    : role === "student" ? "auth-student"
    : role === "any"     ? "auth-any"
    : "auth-public";
  return `<span class="ep-auth ${cls}">${role}</span>`;
}

function path(p: string): string {
  return p.replace(/:([a-zA-Z_]+)/g, '<span class="param">:$1</span>');
}

function pills(codes: [number, string][]): string {
  return `<div class="pills">${codes.map(([s, l]) =>
    `<span class="pill"><span class="code c${s}">${s}</span>${l}</span>`
  ).join("")}</div>`;
}

function pre(code: string): string {
  return `<span class="block-label">Request body</span><pre>${code}</pre>`;
}

function params(rows: [string, string, boolean][]): string {
  return `<span class="block-label">Parameters</span>
<table class="query-table"><thead><tr><th>Name</th><th>Description</th><th></th></tr></thead><tbody>
${rows.map(([n, d, req]) => `<tr>
  <td>${n}</td><td>${d}</td>
  <td>${req ? '<span class="req-badge">required</span>' : '<span class="opt-badge">optional</span>'}</td>
</tr>`).join("")}
</tbody></table>`;
}

function ep(
  m: string,
  p: string,
  desc: string,
  role: string,
  id: string,
  bodyCode: string | null,
  paramRows: [string, string, boolean][] | null,
  codes: [number, string][],
  rl?: string,
): string {
  return `
<div class="ep" id="${id}">
  <div class="ep-header" onclick="t('${id}')">
    ${method(m)}
    <span class="ep-path">${path(p)}</span>
    <span class="ep-desc">${desc}</span>
    ${auth(role)}
    <span class="chevron">▼</span>
  </div>
  <div class="ep-body">
    ${rl ? `<span class="rl-badge">⚡ Rate limited — ${rl}</span><br>` : ""}
    ${paramRows ? params(paramRows) : ""}
    ${bodyCode ? pre(bodyCode) : ""}
    <span class="block-label">Responses</span>${pills(codes)}
  </div>
</div>`;
}

function section(id: string, label: string, note?: string): string {
  return `<div id="${id}" style="margin-top:2rem">
<div class="section"><span class="section-label">${label}</span></div>
${note ? `<div class="info">${note}</div>` : ""}`;
}

const CSS = `
:root {
  --bg:   #0c0f16; --bg1: #11151e; --bg2: #1d222d; --bg3: #262d3b;
  --bd:   #1d2330; --bd-hi: #2a3346;
  --t1:   #f1f4f9; --t2: #aab3c2; --t3: #6b7686; --t4: #444c5c;
  --p:    #1496b3; --p50: #e8fbff; --p100: #c7f5ff; --p200: #99eeff;
  --p700: #0e7088; --p800: #0a4f60; --p900: #062f3b;
  --em:#4dd6a3;--em-bg:rgba(77,214,163,0.1);--em-bd:rgba(77,214,163,0.25);
  --am:#fbbf24;--am-bg:rgba(251,191,36,0.1);--am-bd:rgba(251,191,36,0.25);
  --re:#ff7a4d;--re-bg:rgba(255,122,77,0.1);--re-bd:rgba(255,122,77,0.25);
  --bl:#38d4f0;--bl-bg:rgba(56,212,240,0.1);--bl-bd:rgba(56,212,240,0.25);
  --pu:#a78bfa;--pu-bg:rgba(167,139,250,0.1);--pu-bd:rgba(167,139,250,0.25);
}
*,*::before,*::after{box-sizing:border-box;margin:0;padding:0;}
body{font-family:'IBM Plex Sans',-apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,sans-serif;background:var(--bg);color:var(--t2);line-height:1.6;}
nav{background:var(--p900);border-bottom:2px solid var(--p);padding:0 1.5rem;display:flex;align-items:center;gap:.75rem;height:52px;position:sticky;top:0;z-index:200;}
.nl{font-size:1.05rem;font-weight:700;color:#ffffff;letter-spacing:-.3px;font-family:'IBM Plex Mono',monospace;}
.nl span{color:var(--p200);}
.nb{font-size:.6rem;background:rgba(20,150,179,0.25);border:1px solid rgba(20,150,179,0.5);color:#c7f5ff;padding:2px 8px;font-weight:700;letter-spacing:.5px;text-transform:uppercase;}
.ns{flex:1;}
.nm{font-size:.73rem;color:var(--p100);opacity:.7;}
.layout{display:flex;justify-content:center;min-height:calc(100vh - 52px);}
.sidebar{width:215px;flex-shrink:0;background:var(--bg1);border-right:1px solid var(--bd);padding:1.25rem 0 2rem;position:sticky;top:52px;height:calc(100vh - 52px);overflow-y:auto;}
.sgt{font-size:.6rem;font-weight:700;text-transform:uppercase;letter-spacing:1.2px;color:var(--t4);padding:.6rem 1.1rem .25rem;}
.sl{display:flex;align-items:center;gap:.45rem;padding:.3rem 1.1rem;font-size:.76rem;color:var(--t3);text-decoration:none;cursor:pointer;transition:color .15s,background .15s;border-left:2px solid transparent;}
.sl:hover{color:var(--t1);background:rgba(255,255,255,.04);border-left-color:var(--p);}
.dot{width:5px;height:5px;border-radius:50%;flex-shrink:0;}
.main{width:100%;max-width:900px;padding:2rem 2.5rem 4rem;}
.hero{background:linear-gradient(135deg,var(--p900),var(--bg1));border:1px solid var(--p700);padding:1.75rem 2rem;margin-bottom:2rem;color:var(--t1);}
.hero h1{font-size:1.5rem;font-weight:700;margin-bottom:.3rem;font-family:'IBM Plex Mono',monospace;color:var(--p200);}
.hero p{font-size:.87rem;color:var(--t3);max-width:520px;}
.hm{display:flex;flex-wrap:wrap;gap:1.1rem;margin-top:.9rem;font-size:.75rem;color:var(--t4);}
.hm span::before{content:"· ";}.hm span:first-child::before{content:"";}
.auth-legend{display:flex;gap:.9rem;flex-wrap:wrap;background:var(--bg1);border:1px solid var(--bd);padding:.7rem 1rem;margin-bottom:1.25rem;font-size:.77rem;}
.auth-legend span{display:flex;align-items:center;gap:.35rem;color:var(--t3);}
.info{background:rgba(20,150,179,0.07);border:1px solid var(--p700);border-left:3px solid var(--p);padding:.6rem .9rem;font-size:.79rem;color:var(--t2);margin:.5rem 0 .75rem;}
.info code{font-family:'IBM Plex Mono',monospace;color:var(--p200);font-size:.82em;}
.section{margin-bottom:.4rem;}
.section-label{font-size:.6rem;font-weight:700;text-transform:uppercase;letter-spacing:1.2px;color:var(--t4);padding:0 0 .4rem;display:block;border-bottom:1px solid var(--bd);margin-bottom:.65rem;}
.ep{background:var(--bg1);border:1px solid var(--bd);margin-bottom:.6rem;overflow:hidden;}
.ep-header{display:flex;align-items:center;gap:.6rem;padding:.75rem 1rem;cursor:pointer;user-select:none;transition:background .15s;}
.ep-header:hover{background:var(--bg2);}
.method{font-size:.65rem;font-weight:700;padding:3px 8px;letter-spacing:.4px;flex-shrink:0;font-family:'IBM Plex Mono',monospace;}
.GET{background:var(--bl-bg);color:var(--bl);border:1px solid var(--bl-bd);}
.POST{background:var(--em-bg);color:var(--em);border:1px solid var(--em-bd);}
.PUT{background:var(--am-bg);color:var(--am);border:1px solid var(--am-bd);}
.PATCH{background:var(--pu-bg);color:var(--pu);border:1px solid var(--pu-bd);}
.DELETE{background:var(--re-bg);color:var(--re);border:1px solid var(--re-bd);}
.ep-path{font-family:'IBM Plex Mono',Consolas,monospace;font-size:.8rem;font-weight:600;color:var(--t1);}
.param{color:var(--p200);}
.ep-desc{font-size:.75rem;color:var(--t4);margin-left:auto;text-align:right;}
.ep-auth{font-size:.63rem;padding:2px 7px;font-weight:700;flex-shrink:0;margin-left:.4rem;letter-spacing:.3px;}
.auth-assistant{background:rgba(20,150,179,0.12);color:var(--p200);border:1px solid rgba(20,150,179,0.3);}
.auth-student{background:var(--am-bg);color:var(--am);border:1px solid var(--am-bd);}
.auth-any{background:var(--bg3);color:var(--t3);border:1px solid var(--bd);}
.auth-public{background:var(--bg2);color:var(--t4);border:1px solid var(--bd);}
.chevron{color:var(--t4);font-size:.68rem;transition:transform .2s;flex-shrink:0;}
.ep.open .chevron{transform:rotate(180deg);}
.ep-body{display:none;border-top:1px solid var(--bd);padding:1rem 1.2rem;background:var(--bg);}
.ep.open .ep-body{display:block;}
.block-label{font-size:.62rem;font-weight:700;text-transform:uppercase;letter-spacing:1px;color:var(--t4);margin-bottom:.35rem;display:block;}
pre{background:var(--bg1);border:1px solid var(--bd);padding:.8rem 1rem;font-size:.76rem;line-height:1.75;overflow-x:auto;color:var(--t2);margin-bottom:.85rem;font-family:'IBM Plex Mono',Consolas,monospace;}
.pills{display:flex;gap:.4rem;flex-wrap:wrap;margin-top:.2rem;}
.pill{display:flex;align-items:center;gap:.35rem;font-size:.72rem;background:var(--bg2);border:1px solid var(--bd);padding:3px 9px;}
.pill .code{font-weight:700;font-family:'IBM Plex Mono',monospace;}
.c200{color:var(--em);}.c201{color:var(--em);}.c400{color:var(--am);}.c401{color:var(--re);}
.c403{color:var(--re);}.c404{color:var(--am);}.c409{color:var(--am);}.c429{color:var(--re);}.c500{color:var(--re);}
.query-table{width:100%;border-collapse:collapse;font-size:.77rem;margin-bottom:.85rem;}
.query-table th{text-align:left;font-size:.62rem;text-transform:uppercase;letter-spacing:.8px;color:var(--t4);padding:0 .5rem .35rem;font-weight:700;}
.query-table td{padding:.28rem .5rem;color:var(--t2);vertical-align:top;border-bottom:1px solid var(--bd);}
.query-table td:first-child{font-family:'IBM Plex Mono',monospace;color:var(--p200);font-weight:600;}
.query-table td:last-child{color:var(--t4);font-size:.74rem;}
.req-badge{font-size:.61rem;background:var(--re-bg);color:var(--re);border:1px solid var(--re-bd);padding:1px 5px;font-weight:700;margin-left:3px;}
.opt-badge{font-size:.61rem;background:var(--bg2);color:var(--t4);border:1px solid var(--bd);padding:1px 5px;font-weight:600;margin-left:3px;}
.rl-badge{font-size:.68rem;background:var(--am-bg);color:var(--am);border:1px solid var(--am-bd);padding:2px 8px;font-weight:700;display:inline-block;margin-bottom:.55rem;}
.status-card{background:var(--bg1);border:1px solid var(--bd);padding:1rem 1.25rem;display:flex;align-items:center;gap:.75rem;font-size:.83rem;margin-bottom:.65rem;}
.dot-green{width:8px;height:8px;border-radius:50%;background:var(--em);flex-shrink:0;}
@media(max-width:768px){.sidebar{display:none;}.main{padding:1.25rem 1rem 3rem;}}
`;

function buildContent(): string {
  const parts: string[] = [];

  // Overview
  parts.push(`
<div id="ov">
  <div class="hero">
    <h1>Tapiz REST API</h1>
    <p>Academic course management API — attendance, score sheets, QR sessions, notifications, forms, and more.</p>
    <div class="hm">
      <span>Hono + TypeScript</span><span>PostgreSQL + TypeORM</span>
      <span>JWT Auth</span><span>Valkey rate limiting</span><span>Vercel Serverless</span>
    </div>
  </div>
  <div class="auth-legend">
    <span><span class="ep-auth auth-assistant">assistant</span>JWT role: assistant</span>
    <span><span class="ep-auth auth-student">student</span>JWT role: student</span>
    <span><span class="ep-auth auth-any">any</span>JWT — any role</span>
    <span><span class="ep-auth auth-public">public</span>No auth required</span>
  </div>
  <div class="info">All authenticated routes require <code>Authorization: Bearer &lt;token&gt;</code>. Obtain tokens from <code>POST /api/auth/login</code>, refresh via <code>POST /api/auth/refresh</code>.</div>
</div>`);

  // Health
  parts.push(`
<div id="hlt" style="margin-top:2rem">
  <div class="section"><span class="section-label">Health</span></div>
  <div class="status-card">
    <div class="dot-green"></div>
    <code style="font-size:.81rem">GET /api/health</code>
    <span style="color:var(--g500);font-size:.78rem;margin-left:.5rem">→ DB status, uptime, memory &amp; pool stats</span>
    <span class="ep-auth auth-public" style="margin-left:auto">public</span>
  </div>
</div>`);

  // ── AUTH ──
  parts.push(section("auth", "Auth — /api/auth"));
  parts.push(ep("POST","/api/auth/register","Register new student","public","r-reg",
    `"smer":           "PR",        // required
"indexNumber":    "42",        // required
"enrollmentYear": "2023",      // required
"lastName":       "Petrovic",  // required
"firstName":      "Ana",       // required
"email":          "ana@edu.rs",// required
"password":       "..."        // required`,
    null,[[201,"Registracija uspešna"],[400,"Sva polja su obavezna"],[409,"Email već postoji"]]));

  parts.push(ep("POST","/api/auth/login","Login — returns JWT access token","public","r-login",
    `"email":    "ana@edu.rs",
"password": "..."`,
    null,[[200,'{ "accessToken": "...", "role": "student|assistant" }'],[401,"Pogrešni kredencijali"],[429,"Rate limit exceeded"]],"10 req / 15 min per IP"));

  parts.push(ep("POST","/api/auth/verify-2fa","Complete 2FA login with 6-digit email code","public","r-v2fa",
    `"email": "ana@edu.rs",
"code":  "123456"`,
    null,[[200,'{ "accessToken": "..." }'],[403,"Pogrešan ili istekao kod"],[429,"Rate limit exceeded"]],"5 req / 15 min per IP"));

  parts.push(ep("GET","/api/auth/2fa-status","Get auth user's 2FA enabled flag","any","r-2fas",null,null,[[200,'{ "enabled": true }']]));
  parts.push(ep("POST","/api/auth/toggle-2fa","Enable or disable 2FA for auth user","any","r-tog2fa",'"enabled": true',null,[[200,"2FA je uključena / isključena"],[400,"enabled mora biti boolean"]]));
  parts.push(ep("POST","/api/auth/refresh","Refresh JWT access token","any","r-ref",null,null,[[200,'{ "accessToken": "..." }']]));

  parts.push(ep("GET","/api/auth/assistant-profile","Get auth assistant's own profile","assistant","r-aprof",null,null,[[200,"AssistantProfile"]]));
  parts.push(ep("POST","/api/auth/change-password-assistant","Change assistant's own password","assistant","r-chpa",
    `"currentPassword": "...",
"newPassword":     "..."`,
    null,[[200,"Lozinka je uspešno promenjena"],[400,"Sva polja su obavezna"],[401,"Pogrešna lozinka"]]));
  parts.push(ep("POST","/api/auth/deactivate-account","Deactivate assistant's own account","assistant","r-deaca",'"password": "..."',null,[[200,"Nalog je deaktiviran"]]));
  parts.push(ep("POST","/api/auth/reset-student-password","Generate new temporary password for a student","assistant","r-rstp",'"studentId": 7',null,[[200,"New temp password message"],[404,"Student nije pronađen"]]));

  parts.push(ep("GET","/api/auth/student-profile","Get auth student's own profile","student","r-sprof",null,null,[[200,"StudentProfile"]]));
  parts.push(ep("POST","/api/auth/change-password","Change student's own password","student","r-chps",
    `"currentPassword": "...",
"newPassword":     "..."`,
    null,[[200,"Lozinka je uspešno promenjena"],[401,"Pogrešna lozinka"]]));
  parts.push(ep("POST","/api/auth/deactivate-student-account","Deactivate student's own account","student","r-deacs",'"password": "..."',null,[[200,"Nalog je deaktiviran"]]));

  parts.push(ep("POST","/api/auth/seed-assistant","Bootstrap first assistant account (one-time setup)","public","r-seed",
    `"email":     "admin@edu.rs",
"password":  "...",
"firstName": "Marko",
"lastName":  "Jovic",
"secretKey": "<SEED_SECRET from .env>"`,
    null,[[201,"Asistent kreiran"],[403,"Pogrešan secretKey"]]));
  parts.push("</div>");

  // ── SUBJECTS ──
  parts.push(section("sub","Subjects — /api/subjects"));
  parts.push(ep("GET","/api/subjects","List all subjects","any","s-all",null,null,[[200,"Subject[]"]]));
  parts.push(ep("GET","/api/subjects/my","List subjects owned by auth assistant","assistant","s-my",null,null,[[200,"Subject[]"]]));
  parts.push(ep("GET","/api/subjects/my/inactive","List deactivated subjects of auth assistant","assistant","s-inact",null,null,[[200,"Subject[]"]]));
  parts.push(ep("GET","/api/subjects/enrolled","Subjects the auth user is enrolled in","any","s-enr",null,null,[[200,"Subject[]"]]));
  parts.push(ep("POST","/api/subjects","Create a new subject","assistant","s-crt",
    `"name":             "Programiranje 1", // required
"code":             "P1",             // required
"absenceThreshold": 30                // optional — max absence % (default 30)`,
    null,[[201,"Subject"],[400,"Naziv i šifra su obavezni"]]));
  parts.push(ep("PATCH","/api/subjects/:id","Update subject properties","assistant","s-upd",
    `"name":             "...", // optional
"code":             "...", // optional
"absenceThreshold": 25    // optional`,
    [[":id","Subject ID",true]],[[200,"Subject"],[403,"Nije vlasnik"],[404,"Predmet nije pronađen"]]));
  parts.push(ep("DELETE","/api/subjects/:id","Soft-delete (deactivate) a subject","assistant","s-del",null,[[":id","Subject ID",true]],[[200,"Predmet deaktiviran"],[403,"Nije vlasnik"]]));
  parts.push(ep("PATCH","/api/subjects/:id/activate","Re-activate a deactivated subject","assistant","s-act",null,[[":id","Subject ID",true]],[[200,"Predmet aktiviran"]]));
  parts.push(ep("GET","/api/subjects/:id/students","List enrolled students for a subject","assistant","s-stus",null,[[":id","Subject ID",true]],[[200,"Student[]"]]));
  parts.push(ep("POST","/api/subjects/:id/enroll","Enroll a single student in a subject","assistant","s-enroll",'"studentId": 7',[[":id","Subject ID",true]],[[200,"Student upisano"],[409,"Već upisan"]]));
  parts.push(ep("POST","/api/subjects/:id/enroll-bulk","Bulk enroll multiple students","assistant","s-ebulk",'"studentIds": [7, 8, 12]',[[":id","Subject ID",true]],[[200,'{ "enrolled": 3, "failed": 0 }']]));
  parts.push(ep("DELETE","/api/subjects/:id/enroll/:studentId","Unenroll a student from a subject","assistant","s-unenr",null,[[":id","Subject ID",true],[":studentId","Student ID",true]],[[200,"Student otpisan"],[404,"Nije upisan"]]));
  parts.push(ep("GET","/api/subjects/:id/assistants","List assistants assigned to a subject","assistant","s-asts",null,[[":id","Subject ID",true]],[[200,"Assistant[]"]]));
  parts.push(ep("POST","/api/subjects/:id/assistants","Assign a co-assistant to a subject","assistant","s-addast",'"assistantId": 3',[[":id","Subject ID",true]],[[201,"Asistent dodat"],[409,"Već dodat"]]));
  parts.push(ep("DELETE","/api/subjects/:id/assistants/:assistantId","Remove a co-assistant from a subject","assistant","s-rmast",null,[[":id","Subject ID",true],[":assistantId","Assistant ID",true]],[[200,"Asistent uklonjen"]]));
  parts.push("</div>");

  // ── SESSIONS ──
  parts.push(section("ses","Sessions — /api/sessions",
    "Valid session types: <code>Predavanja</code> · <code>Računarske vežbe</code> · <code>Auditorne vežbe</code> · <code>Labaratorijske vežbe</code>"));
  parts.push(ep("GET","/api/sessions","List all sessions for a subject","assistant","se-all",null,[["subjectId","Subject ID",true]],[[200,"Session[]"]]));
  parts.push(ep("GET","/api/sessions/active","Get the currently active (open QR) session","assistant","se-act",null,[["subjectId","Subject ID",true]],[[200,"Session | null"]]));
  parts.push(ep("POST","/api/sessions/generate","Create a session and generate its QR code","assistant","se-gen",
    `"subjectId":     12,                 // required
"sessionNumber": 3,                  // required
"sessionType":   "Računarske vežbe"  // optional`,
    null,[[200,'{ "qrDataUrl": "data:image/png...", "session": {...}, "expiresInSeconds": 300 }'],[400,"Neispravan tip termina"]]));
  parts.push(ep("POST","/api/sessions/rotate/:id","Rotate QR UUID mid-session (no expiry change)","assistant","se-rot",null,[[":id","Session ID",true]],[[200,'{ "qrDataUrl": "...", "token": "uuid" }'],[404,"Termin nije pronađen"]]));
  parts.push(ep("POST","/api/sessions/invalidate","Close a session — deactivates QR, keeps attendances","assistant","se-inv",'"sessionId": 5',null,[[200,"QR poništen, sesija deaktivirana"],[404,"Termin nije pronađen"]]));
  parts.push(ep("DELETE","/api/sessions/:id","Permanently delete a session and its attendances","assistant","se-del",null,[[":id","Session ID",true]],[[200,"Termin je uspešno obrisan"],[403,"Nije vlasnik subjekta"]]));
  parts.push("</div>");

  // ── ATTENDANCE ──
  parts.push(section("att","Attendance — /api/attendance"));
  parts.push(ep("POST","/api/attendance/scan","Student scans QR code to record attendance","student","a-scan",
    `"sessionId": 5,
"token":     "uuid-from-qr"`,
    null,[[200,"Attendance record"],[400,"Token istekao / Neispravan token"],[403,"Student nije upisan"],[409,"Prisustvo već evidentirano"]]));
  parts.push(ep("GET","/api/attendance/my","Student: own attendance for a subject","student","a-my",null,[["subjectId","Subject ID",true]],[[200,"AttendanceRecord[]"]]));
  parts.push(ep("GET","/api/attendance/all","All attendance records for a subject","assistant","a-all",null,[["subjectId","Subject ID",true]],[[200,"AttendanceRecord[]"]]));
  parts.push(ep("GET","/api/attendance/stats","Aggregated stats per session and per student","assistant","a-stats",null,[["subjectId","Subject ID",true]],[[200,"{ perSession, perStudent, totalSessions, totalStudents }"]]));
  parts.push(ep("GET","/api/attendance/matrix","Full session × student presence matrix","assistant","a-mat",null,[["subjectId","Subject ID",true]],[[200,"AttendanceMatrix"]]));
  parts.push(ep("POST","/api/attendance/manual","Manually record one student's attendance","assistant","a-man",
    `"subjectId": 12,
"studentId": 7,
"sessionId": 5`,
    null,[[201,"Attendance record"],[409,"Već evidentirano"]]));
  parts.push(ep("POST","/api/attendance/manual-bulk","Bulk manually record attendance for multiple students","assistant","a-mbulk",
    `"subjectId":  12,
"sessionId":  5,
"studentIds": [7, 8, 12]`,
    null,[[201,'{ "added": [...], "failed": 0 }']]));
  parts.push(ep("DELETE","/api/attendance/:id","Delete a single attendance record","assistant","a-del",null,[[":id","Attendance ID",true],["subjectId","Subject ID",true]],[[200,"Prisustvo obrisano"],[404,"Nije pronađeno"]]));
  parts.push("</div>");

  // ── SCORE SHEETS ──
  parts.push(section("sht","Score Sheets — /api/score-sheets",
    "Column types: <code>number</code> — plain numeric; <code>formula</code> — server-side computed (supports SUM, IF, col{N} references). Formula columns are highlighted in teal in the PDF export."));
  parts.push(ep("GET","/api/score-sheets","List all sheets for a subject","assistant","sh-ls",null,[["subjectId","Subject ID",true]],[[200,"ScoreSheet[]"]]));
  parts.push(ep("POST","/api/score-sheets","Create a new score sheet","assistant","sh-crt",
    `"subjectId":    12,
"name":         "Kolokvijum 1",
"academicYear": "2024/25"`,
    null,[[201,"ScoreSheet"],[400,"Polja su obavezna"]]));
  parts.push(ep("GET","/api/score-sheets/:id","Get full sheet with columns, rows, and computed cells","assistant","sh-get",null,[[":id","Sheet ID",true]],[[200,"SheetFullView"],[404,"Sheet not found"]]));
  parts.push(ep("PATCH","/api/score-sheets/:id/rename","Rename a sheet","assistant","sh-ren",'"name": "Novi naziv"',[[":id","Sheet ID",true]],[[200,"ok"]]));
  parts.push(ep("DELETE","/api/score-sheets/:id","Delete a sheet with all its columns, rows, and cells","assistant","sh-del",null,[[":id","Sheet ID",true]],[[200,"ok"],[403,"Nije vlasnik"]]));
  parts.push(ep("POST","/api/score-sheets/:id/columns","Add a column to a sheet","assistant","sh-addcol",
    `"name":      "Domaci 1",    // required
"type":      "number",      // required: "number" | "formula"
"maxPoints": 10,            // optional (number columns)
"formula":   "SUM(col1)"   // optional (formula columns)`,
    [[":id","Sheet ID",true]],[[201,"Column"],[400,"name i type su obavezni"]]));
  parts.push(ep("PATCH","/api/score-sheets/columns/:colId","Update column name, maxPoints, formula, or visibility","assistant","sh-updcol",
    `"name":      "...",  // optional
"maxPoints": 20,     // optional
"formula":   "...",  // optional
"isHidden":  false   // optional`,
    [[":colId","Column ID",true]],[[200,"ok"]]));
  parts.push(ep("DELETE","/api/score-sheets/columns/:colId","Delete a column and all its cells","assistant","sh-delcol",null,[[":colId","Column ID",true]],[[200,"ok"]]));
  parts.push(ep("POST","/api/score-sheets/:id/columns/reorder","Reorder columns by providing sorted ID array","assistant","sh-reord",'"orderedIds": [3, 1, 2]',[[":id","Sheet ID",true]],[[200,"ok"]]));
  parts.push(ep("PUT","/api/score-sheets/cells","Set a single cell value","assistant","sh-cell",
    `"rowId":    14,
"columnId": 3,
"value":    "8.5"  // empty string clears the cell`,
    null,[[200,"ok"],[400,"rowId i columnId su obavezni"]]));
  parts.push(ep("POST","/api/score-sheets/:id/rows","Add a row (linked student or manual entry)","assistant","sh-addrow",
    `"studentId":   7,              // optional — links enrolled student
"studentName": "Ana Petrovic", // optional — manual entry
"indexNumber": "PR 42/2023"   // optional`,
    [[":id","Sheet ID",true]],[[201,"Row"],[409,"Student već u tabeli"]]));
  parts.push(ep("DELETE","/api/score-sheets/rows/:rowId","Delete a row and all its cells","assistant","sh-delrow",null,[[":rowId","Row ID",true]],[[200,"ok"]]));
  parts.push(ep("POST","/api/score-sheets/:id/import-students","Auto-create rows for all enrolled students not yet in the sheet","assistant","sh-import",null,[[":id","Sheet ID",true]],[[200,'{ "imported": 12, "skipped": 3 }']]));
  parts.push(ep("POST","/api/score-sheets/transfer","Copy column values between two sheets with a column mapping","assistant","sh-xfer",
    `"sourceSheetId": 1,
"targetSheetId": 2,
"columnMapping": [
  { "sourceColumnId": 3, "targetColumnId": 7 }
]`,
    null,[[200,"Transfer summary"],[400,"Polja su obavezna"]]));
  parts.push(ep("GET","/api/score-sheets/student/subjects","Student: list subjects that have at least one sheet","student","sh-ssub",null,null,[[200,"SubjectWithSheets[]"]]));
  parts.push(ep("GET","/api/score-sheets/student/sheet/:sheetId","Student: read-only view of own row in a sheet","student","sh-srow",null,[[":sheetId","Sheet ID",true]],[[200,"StudentSheetView"],[403,"Student nije u ovoj tabeli"]]));
  parts.push("</div>");

  // ── VERSIONS ──
  parts.push(section("ver","Sheet Versions — /api/versions",
    "Versions are full JSONB snapshots of a sheet's state. Stored newest-first. Use <code>enforce-limit</code> to prune old entries."));
  parts.push(ep("POST","/api/versions","Save a named snapshot of a sheet","assistant","v-crt",
    `"sheetId":  1,
"label":    "Pre kolokvijuma",
"snapshot": { ...full sheet JSON... }  // required, valid object`,
    null,[[201,"Version"],[400,"Polja su obavezna"]]));
  parts.push(ep("GET","/api/versions","List all versions for a sheet (newest first)","assistant","v-ls",null,[["sheetId","Sheet ID",true]],[[200,"Version[]"]]));
  parts.push(ep("GET","/api/versions/latest","Get the most recent version of a sheet","assistant","v-lat",null,[["sheetId","Sheet ID",true]],[[200,"Version | null"]]));
  parts.push(ep("GET","/api/versions/:id","Get one version by ID","assistant","v-get",null,[[":id","Version ID",true]],[[200,"Version"],[404,"Verzija nije pronađena"]]));
  parts.push(ep("DELETE","/api/versions/:id","Delete a specific version","assistant","v-del",null,[[":id","Version ID",true]],[[200,"Verzija obrisana"],[404,"Nije pronađena"]]));
  parts.push(ep("POST","/api/versions/enforce-limit","Trim old versions keeping only the N newest","assistant","v-lim",null,[["sheetId","Sheet ID",true],["maxVersions","Number to keep",true]],[[200,"Ograničenje primenjeno"]]));
  parts.push("</div>");

  // ── STUDENTS ──
  parts.push(section("stu","Students — /api/students"));
  parts.push(ep("GET","/api/students","Paginated list of all students","assistant","st-all",null,[["page","Page number",false],["limit","Items per page (default 50)",false]],[[200,"{ data: Student[], total, page, limit }"]]));
  parts.push(ep("GET","/api/students/me","Student: get own full profile","student","st-me",null,null,[[200,"StudentProfile"]]));
  parts.push(ep("PUT","/api/students/:id","Update student fields","assistant","st-upd",
    `"firstName":      "...", // optional
"lastName":       "...", // optional
"email":          "...", // optional
"smer":           "...", // optional
"indexNumber":    42,    // optional
"enrollmentYear": 2023   // optional`,
    [[":id","Student ID",true]],[[200,"Student"],[404,"Student nije pronađen"]]));
  parts.push("</div>");

  // ── ASSISTANTS ──
  parts.push(section("ast","Assistants — /api/assistants"));
  parts.push(ep("GET","/api/assistants","List all assistant accounts","assistant","as-all",null,null,[[200,"Assistant[]"]]));
  parts.push("</div>");

  // ── NOTIFICATIONS ──
  parts.push(section("ntf","Notifications — /api/notifications",
    "Auto-generated on QR scan: <code>ABSENCE_WARNING</code> (≤ 2 absences remaining) and <code>THRESHOLD_EXCEEDED</code> (over limit). Only one unread notification per student / subject / type."));
  parts.push(ep("GET","/api/notifications","Student: paginated notification list","student","n-all",null,[["page","Page",false],["limit","Limit (default 50)",false]],[[200,"{ data: Notification[], total, unread }"]]));
  parts.push(ep("GET","/api/notifications/unread-count","Student: count unread notifications","student","n-cnt",null,null,[[200,'{ "count": 3 }']]));
  parts.push(ep("POST","/api/notifications/read-all","Student: mark all notifications as read","student","n-rall",null,null,[[200,"Sve označene kao pročitane"]]));
  parts.push(ep("PATCH","/api/notifications/:id/read","Student: mark one notification as read","student","n-one",null,[[":id","Notification ID",true]],[[200,"Notifikacija pročitana"],[404,"Nije pronađena"]]));
  parts.push("</div>");

  // ── REPORTS ──
  parts.push(section("rpt","Reports — /api/reports",
    "Cached in Valkey for 5 minutes per assistant. Aggregates attendance across all subjects the assistant owns."));
  parts.push(ep("GET","/api/reports/weekly","Attendance report — last 7 days","assistant","rp-w",null,null,[[200,'{ "period": "weekly", "reports": [...] }']]));
  parts.push(ep("GET","/api/reports/monthly","Attendance report — last 30 days","assistant","rp-m",null,null,[[200,'{ "period": "monthly", "reports": [...] }']]));
  parts.push("</div>");

  // ── FORMS ──
  parts.push(section("frm","Forms — /api/forms"));
  parts.push(ep("GET","/api/forms","List all forms created by auth assistant","assistant","f-ls",null,null,[[200,"Form[]"]]));
  parts.push(ep("POST","/api/forms","Create a form with optional questions","assistant","f-crt",
    `"title":       "Anketa",     // required
"description": "...",        // optional
"questions": [               // optional — can be added later
  {
    "label":    "Kako ocenjujete?",
    "type":     "text",
    "position": 1,
    "options":  []
  }
]`,
    null,[[201,"Form"],[400,"Naslov je obavezan"]]));
  parts.push(ep("GET","/api/forms/:id","Get form details and its questions","assistant","f-get",null,[[":id","Form ID",true]],[[200,"FormWithQuestions"],[403,"Nije vlasnik"],[404,"Forma nije pronađena"]]));
  parts.push(ep("PUT","/api/forms/:id","Update form metadata and replace questions","assistant","f-upd",
    `"title":       "...",  // optional
"description": "...",  // optional
"isActive":    false,  // optional
"questions":   [...]   // optional — replaces existing questions`,
    [[":id","Form ID",true]],[[200,"Forma ažurirana"],[403,"Nije vlasnik"]]));
  parts.push(ep("DELETE","/api/forms/:id","Delete a form and all its responses","assistant","f-del",null,[[":id","Form ID",true]],[[200,"Forma obrisana"],[403,"Nije vlasnik"]]));
  parts.push(ep("GET","/api/forms/:id/responses","Get all submitted responses for a form","assistant","f-resp",null,[[":id","Form ID",true]],[[200,"FormResponse[]"],[403,"Nije vlasnik"]]));
  parts.push(ep("GET","/api/forms/public/:token","Fetch a public form by its share token","public","f-pub",null,[[":token","Public share token",true]],[[200,"PublicFormView"],[404,"Forma nije pronađena"]]));
  parts.push(ep("POST","/api/forms/public/:token/submit","Submit a response to a public form","public","f-sub",
    `"answers": {
  "q1": "Odgovor tekst",
  "q2": ["Opcija A", "Opcija B"]
}`,
    [[":token","Public share token",true]],[[201,"Odgovor je sačuvan"],[400,"Odgovori su obavezni"],[404,"Forma nije aktivna"]]));
  parts.push("</div>");

  // ── MAINTENANCE ──
  parts.push(section("mnt","Maintenance — /api/maintenance",
    "State stored in Valkey. The activating assistant bypasses the maintenance gate. All other users are blocked until the window expires or is manually stopped."));
  parts.push(ep("GET","/api/maintenance/status","Poll current maintenance state","public","m-st",null,null,[[200,'{ "isActive": false, "expiresAt": null, "activatedBy": null }']]));
  parts.push(ep("POST","/api/maintenance/start","Activate a timed maintenance window (1–60 min)","assistant","m-on",'"durationMinutes": 30',null,[[201,'{ "isActive": true, "expiresAt": "...", "activatedBy": 2 }'],[400,"durationMinutes mora biti između 1 i 60"]]));
  parts.push(ep("POST","/api/maintenance/stop","Immediately end the active maintenance window","assistant","m-off",null,null,[[200,'{ "isActive": false }']]));
  parts.push("</div>");

  return parts.join("\n");
}

export const docsHtml = `<!DOCTYPE html>
<html lang="sr">
<head>
<meta charset="UTF-8"/>
<meta name="viewport" content="width=device-width,initial-scale=1.0"/>
<title>Tapiz REST API — Docs</title>
<style>${CSS}</style>
</head>
<body>
<nav>
  <span class="nl">tapiz<span>api</span></span>
  <span class="nb">v8.5.1</span>
  <span class="ns"></span>
  <span class="nm">Base URL: /api · JWT: Bearer token</span>
</nav>
<div class="layout">
<main class="main">
${buildContent()}
</main>
</div>
<script>
function t(id){document.getElementById(id).classList.toggle("open");}
function go(id){const el=document.getElementById(id);if(el)el.scrollIntoView({behavior:"smooth",block:"start"});}
</script>
</body>
</html>`;