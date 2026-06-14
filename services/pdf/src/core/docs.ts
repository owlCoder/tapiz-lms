const DARK_CSS = `
<style>
:root {
  --t-ink-100: #06080c;
  --t-ink-200: #0c0f16;
  --t-ink-300: #11151e;
  --t-ink-400: #1d222d;
  --t-border:  #1d2330;
  --t-border-hi: #2a3346;
  --t-txt-1: #f1f4f9;
  --t-txt-2: #c3cedf;
  --t-txt-3: #8b97ac;
  --t-pri-300: #5ee7ff;
  --t-pri-500: #1eb5d4;
  --t-pri-700: #0e7088;
  --t-sig:  #d4ff3a;
  --t-warn: #ff7a4d;
  --t-surface-noise:
    radial-gradient(circle at 20% 20%, color-mix(in srgb, var(--t-pri-300) 14%, transparent), transparent 28rem),
    radial-gradient(circle at 80% 0%, color-mix(in srgb, var(--t-sig) 10%, transparent), transparent 24rem);
}
html, body {
  margin: 0;
  background: var(--t-surface-noise), var(--t-ink-200);
  color: var(--t-txt-1);
  font-family: "IBM Plex Sans","Segoe UI",sans-serif;
}

.t-topbar {
  position: sticky; top: 0; z-index: 1000;
  display: flex; align-items: center; justify-content: space-between; gap: 12px;
  padding: 10px 14px; border-bottom: 1px solid var(--t-border-hi);
  background: color-mix(in srgb, var(--t-ink-100) 82%, transparent);
  backdrop-filter: blur(14px);
}
.t-brand { display: flex; align-items: center; gap: 10px; font-size: 13px; }
.t-brand strong { font-family: "IBM Plex Mono",ui-monospace,monospace; color: var(--t-pri-300); letter-spacing:.04em; }
.t-version { color: var(--t-txt-3); font-family: "IBM Plex Mono",ui-monospace,monospace; }
.t-status { color: var(--t-txt-2); border: 1px solid var(--t-border-hi); padding: 2px 8px; font-size: 11px; font-family: "IBM Plex Mono",ui-monospace,monospace; letter-spacing:.08em; }
.t-status.ok   { color: var(--t-sig);  border-color: #5a700f; }
.t-status.fail { color: var(--t-warn); border-color: #7a3a25; }
.t-links { display: flex; gap: 10px; }
.t-links a { color: var(--t-pri-300); text-decoration: none; font-size: 12px; border: 1px solid var(--t-border); padding: 4px 8px; }
.t-links a:hover { border-color: var(--t-pri-700); color: #fff; }

.t-health { max-width: 1320px; margin: 12px auto 8px; padding: 0 12px; }
.t-banner { display: flex; align-items: center; gap: 8px; padding: 10px 12px; border: 1px solid var(--t-border-hi); background: color-mix(in srgb, var(--t-ink-300) 82%, var(--t-ink-200)); box-shadow: 0 14px 32px rgba(0,0,0,0.2); }
.t-dot { width: 8px; height: 8px; border-radius: 999px; background: var(--t-txt-3); }
.t-dot.ok   { background: var(--t-sig); }
.t-dot.fail { background: var(--t-warn); }
.t-htitle { font-size: 12px; font-weight: 700; color: var(--t-txt-1); }
.t-htime  { margin-left: auto; font-family: "IBM Plex Mono",ui-monospace,monospace; font-size: 11px; color: var(--t-txt-3); }
.t-hgrid  { margin-top: 8px; display: grid; grid-template-columns: repeat(3,minmax(0,1fr)); gap: 8px; }
.t-hcard  { border: 1px solid var(--t-border); background: var(--t-ink-300); padding: 8px 10px; display: flex; flex-direction: column; gap: 4px; box-shadow: 0 14px 32px rgba(0,0,0,0.18); }
.t-hcard .k { color: var(--t-txt-3); font-size: 10px; text-transform: uppercase; letter-spacing:.08em; font-family: "IBM Plex Mono",ui-monospace,monospace; }
.t-hcard strong { color: var(--t-txt-1); font-size: 13px; font-family: "IBM Plex Mono",ui-monospace,monospace; }

.swagger-ui { background: transparent; color: var(--t-txt-2); }
.swagger-ui .topbar, .swagger-ui .scheme-container, .swagger-ui .information-container { display: none; }
.swagger-ui .wrapper { max-width: 1320px; }
.swagger-ui .opblock { border-radius: 0!important; box-shadow: none!important; border-width: 1px!important; }
.swagger-ui .opblock-tag { color: var(--t-txt-1)!important; border-bottom-color: var(--t-border)!important; font-family: "IBM Plex Mono",ui-monospace,monospace; }
.swagger-ui .opblock .opblock-summary { border-color: var(--t-border-hi)!important; }
.swagger-ui .opblock-section-header, .swagger-ui .responses-inner h4, .swagger-ui .responses-inner h5 { background: var(--t-ink-300)!important; color: var(--t-txt-1)!important; border-color: var(--t-border-hi)!important; }
.swagger-ui .opblock-section-header h4, .swagger-ui .opblock-section-header label, .swagger-ui .opblock-section-header span { color: var(--t-txt-1)!important; }
.swagger-ui .opblock .opblock-summary-path { color: #e9f4ff!important; font-weight: 700!important; }
.swagger-ui .opblock .opblock-summary-description { color: var(--t-txt-2)!important; }
.swagger-ui .opblock-description-wrapper, .swagger-ui .responses-inner h4, .swagger-ui .responses-inner h5,
.swagger-ui label, .swagger-ui p, .swagger-ui td, .swagger-ui th,
.swagger-ui .parameter__type, .swagger-ui .parameter__name.required span, .swagger-ui .tab li { color: var(--t-txt-2)!important; }
.swagger-ui .model-title, .swagger-ui .response-col_status, .swagger-ui .response-col_links, .swagger-ui .parameter__name { color: var(--t-txt-1)!important; }
.swagger-ui .btn, .swagger-ui input, .swagger-ui select, .swagger-ui textarea { border-radius: 0!important; box-shadow: none!important; }
.swagger-ui input, .swagger-ui textarea, .swagger-ui select { background: var(--t-ink-300)!important; color: var(--t-txt-1)!important; border-color: var(--t-border-hi)!important; }
.swagger-ui select { appearance: none!important; -webkit-appearance: none!important; padding-right: 2rem!important; background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' fill='none' viewBox='0 0 20 20'%3E%3Cpath stroke='%23ffffff' stroke-linecap='round' stroke-linejoin='round' stroke-width='1.6' d='M6 8l4 4 4-4'/%3E%3C/svg%3E")!important; background-repeat: no-repeat!important; background-position: right 0.55rem center!important; background-size: 1rem 1rem!important; }
.swagger-ui .opblock-summary-control, .swagger-ui .opblock-summary-control svg, .swagger-ui .opblock-summary-control svg path,
.swagger-ui .opblock-tag svg, .swagger-ui .opblock-tag svg path { color:#fff!important; fill:#fff!important; stroke:#fff!important; }
.swagger-ui .tab li { color: var(--t-txt-2)!important; }
.swagger-ui .tab li.active { color: var(--t-txt-1)!important; border-bottom-color: var(--t-pri-300)!important; }
.swagger-ui .highlight-code, .swagger-ui pre, .swagger-ui .microlight { background: var(--t-ink-300)!important; border-radius: 0!important; color: #d7e6ff!important; }
.swagger-ui .btn.execute { background: var(--t-pri-500)!important; border-color: var(--t-pri-700)!important; color: #001218!important; font-weight: 700; }
.swagger-ui .btn.try-out__btn, .swagger-ui .btn.cancel, .swagger-ui .btn.authorize { border-color: var(--t-border-hi)!important; color: var(--t-txt-1)!important; background: var(--t-ink-300)!important; }
.swagger-ui .btn.cancel { background: color-mix(in srgb,var(--t-warn) 14%,var(--t-ink-300))!important; border-color: color-mix(in srgb,var(--t-warn) 45%,var(--t-border-hi))!important; color:#ffd5c7!important; }
.swagger-ui .btn.authorize svg { fill: var(--t-pri-300)!important; }
.swagger-ui .response-col_status, .swagger-ui .response-col_description, .swagger-ui .parameters-col_name, .swagger-ui .parameters-col_description { color: var(--t-txt-1)!important; }
.swagger-ui table thead tr th, .swagger-ui table thead tr td { color: var(--t-txt-1)!important; border-color: var(--t-border)!important; }
.swagger-ui .opblock-get    { background: color-mix(in srgb,var(--t-pri-500) 12%,transparent); border-color: color-mix(in srgb,var(--t-pri-500) 55%,var(--t-border)); }
.swagger-ui .opblock-post   { background: color-mix(in srgb,var(--t-sig)     12%,transparent); border-color: color-mix(in srgb,var(--t-sig)     55%,var(--t-border)); }
.swagger-ui .opblock-delete { background: color-mix(in srgb,var(--t-warn)    12%,transparent); border-color: color-mix(in srgb,var(--t-warn)    55%,var(--t-border)); }
.swagger-ui .opblock-put, .swagger-ui .opblock-patch { background: color-mix(in srgb,#fbbf24 12%,transparent); border-color: color-mix(in srgb,#fbbf24 55%,var(--t-border)); }
</style>`;

export const docsHtml = /* html */ `<!DOCTYPE html>
<html lang="sr">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Tapiz PDF Service — API Docs</title>
  <link rel="stylesheet" href="https://unpkg.com/swagger-ui-dist@5/swagger-ui.css" />
  ${DARK_CSS}
</head>
<body>

<div class="t-topbar">
  <div class="t-brand">
    <strong>Tapiz (PDF API)</strong>
    <span class="t-version">v2.0</span>
    <span id="t-status" class="t-status">CHECKING</span>
  </div>
  <div class="t-links">
    <a href="/api/health">Health</a>
  </div>
</div>

<div class="t-health">
  <div class="t-banner">
    <span id="t-dot" class="t-dot"></span>
    <span id="t-htitle" class="t-htitle">Loading health...</span>
    <span id="t-htime" class="t-htime">-</span>
  </div>
  <div class="t-hgrid">
    <div class="t-hcard"><span class="k">Service</span><strong>tapiz-pdf-api</strong></div>
    <div class="t-hcard"><span class="k">Status</span><strong id="h-status">-</strong></div>
    <div class="t-hcard"><span class="k">Rate limit</span><strong>10 req / 15 min</strong></div>
  </div>
</div>

<div id="swagger-ui"></div>

<script src="https://unpkg.com/swagger-ui-dist@5/swagger-ui-bundle.js"></script>
<script>
const spec = {
  openapi: "3.0.3",
  info: {
    title: "Tapiz PDF Service",
    version: "2.0.0",
    description: "REST API for generating styled PDF documents — scoresheets, attendance stats, forms, sessions and question banks.\\n\\n**Rate limit:** 10 requests per IP per 15 minutes. Backed by Valkey/Redis; degrades gracefully to in-memory. Exceeding the limit returns **HTTP 429**."
  },
  servers: [{ url: "/api/pdf", description: "PDF service" }],
  paths: {
    "/scoresheet": {
      post: {
        summary: "Generate scoresheet PDF",
        description: "Returns a styled PDF with a per-student score table, per-column statistics cards, and a summary section.",
        tags: ["Scoresheet"],
        requestBody: {
          required: true,
          content: {
            "application/json": {
              schema: { \$ref: "#/components/schemas/ScoresheetBody" },
              example: {
                name: "Matematika 1",
                academicYear: "2024/25",
                exportColumns: ["col1", "col2", "total"],
                columns: [
                  { id: "col1", name: "Kolokvijum 1", maxPoints: 30 },
                  { id: "col2", name: "Kolokvijum 2", maxPoints: 30 },
                  { id: "total", name: "Ukupno", maxPoints: 60, type: "formula" }
                ],
                rows: [
                  { studentName: "Ana Petrović", indexNumber: "1234/24", computedCells: { col1: 24, col2: 27, total: 51 } }
                ]
              }
            }
          }
        },
        responses: {
          "200": { description: "PDF binary", content: { "application/pdf": { schema: { type: "string", format: "binary" } } } },
          "400": { description: "Invalid payload", content: { "application/json": { schema: { \$ref: "#/components/schemas/ErrorResponse" } } } },
          "429": { description: "Rate limit exceeded" },
          "500": { description: "Generation error" }
        }
      }
    },
    "/stats": {
      post: {
        summary: "Generate attendance statistics PDF",
        description: "Returns a PDF with attendance statistics per student and per session, including pass/fail counts and overall summary.",
        tags: ["Attendance"],
        requestBody: {
          required: true,
          content: {
            "application/json": {
              schema: { \$ref: "#/components/schemas/StatsBody" },
              example: {
                subject: { name: "Matematika 1", code: "MAT101", absenceThreshold: 3 },
                stats: {
                  totalSessions: 15,
                  totalStudents: 30,
                  perStudent: [{ count: "2", lastName: "Petrović", firstName: "Ana", indexNumber: "1234/24" }],
                  perSession: [{ sessionNumber: "1", count: "28" }]
                },
                matrix: { enrolledCount: 30 }
              }
            }
          }
        },
        responses: {
          "200": { description: "PDF binary", content: { "application/pdf": { schema: { type: "string", format: "binary" } } } },
          "400": { description: "Invalid payload", content: { "application/json": { schema: { \$ref: "#/components/schemas/ErrorResponse" } } } },
          "429": { description: "Rate limit exceeded" },
          "500": { description: "Generation error" }
        }
      }
    },
    "/attendances": {
      post: {
        summary: "Generate attendance list PDF",
        description: "Returns a PDF listing all individual attendance records grouped by student.",
        tags: ["Attendance"],
        requestBody: {
          required: true,
          content: {
            "application/json": {
              schema: { \$ref: "#/components/schemas/AttendancesBody" },
              example: {
                subject: { name: "Matematika 1", code: "MAT101" },
                attendances: [
                  {
                    recordedAt: "2025-03-01T10:00:00.000Z",
                    student: { lastName: "Petrović", firstName: "Ana", indexNumber: "1234/24" },
                    session: { sessionNumber: 1, sessionType: "lecture" }
                  }
                ]
              }
            }
          }
        },
        responses: {
          "200": { description: "PDF binary", content: { "application/pdf": { schema: { type: "string", format: "binary" } } } },
          "400": { description: "Invalid payload", content: { "application/json": { schema: { \$ref: "#/components/schemas/ErrorResponse" } } } },
          "429": { description: "Rate limit exceeded" },
          "500": { description: "Generation error" }
        }
      }
    },
    "/forms": {
      post: {
        summary: "Generate form responses PDF",
        description: "Returns a PDF with tabulated form responses, one row per submission.",
        tags: ["Forms"],
        requestBody: {
          required: true,
          content: {
            "application/json": {
              schema: { \$ref: "#/components/schemas/FormsBody" },
              example: {
                formTitle: "Anketa o zadovoljstvu",
                questions: [
                  { id: "q1", label: "Ime i prezime" },
                  { id: "q2", label: "Ocena kursa" }
                ],
                responses: [
                  { submittedAt: "2025-06-01T10:30:00.000Z", answers: { q1: "Ana Petrović", q2: "5" } }
                ]
              }
            }
          }
        },
        responses: {
          "200": { description: "PDF binary", content: { "application/pdf": { schema: { type: "string", format: "binary" } } } },
          "400": { description: "Invalid payload", content: { "application/json": { schema: { \$ref: "#/components/schemas/ErrorResponse" } } } },
          "429": { description: "Rate limit exceeded" },
          "500": { description: "Generation error" }
        }
      }
    },
    "/sessions": {
      post: {
        summary: "Generate sessions list PDF",
        description: "Returns a PDF with a table of all teaching sessions for a subject.",
        tags: ["Sessions"],
        requestBody: {
          required: true,
          content: {
            "application/json": {
              schema: { \$ref: "#/components/schemas/SessionsBody" },
              example: {
                subjectName: "Matematika 1",
                exportedAt: "2025-06-01T00:00:00.000Z",
                sessions: [
                  { id: 1, sessionNumber: 1, sessionType: "lecture", date: "2025-03-01T08:00:00.000Z" }
                ]
              }
            }
          }
        },
        responses: {
          "200": { description: "PDF binary", content: { "application/pdf": { schema: { type: "string", format: "binary" } } } },
          "400": { description: "Invalid payload", content: { "application/json": { schema: { \$ref: "#/components/schemas/ErrorResponse" } } } },
          "429": { description: "Rate limit exceeded" },
          "500": { description: "Generation error" }
        }
      }
    },
    "/question-bank": {
      post: {
        summary: "Generate question bank PDF",
        description: "Returns a PDF with all questions, options, tags and (optionally) correct answers.",
        tags: ["Question Bank"],
        requestBody: {
          required: true,
          content: {
            "application/json": {
              schema: { \$ref: "#/components/schemas/QuestionBankBody" },
              example: {
                title: "Banka pitanja — Matematika 1",
                includeAnswers: false,
                exportedAt: "2025-06-01T00:00:00.000Z",
                questions: [
                  {
                    id: 1,
                    text: "Koliko je 2 + 2?",
                    type: "single",
                    points: 1,
                    options: [
                      { text: "3", is_correct: false },
                      { text: "4", is_correct: true }
                    ],
                    tags: [{ name: "Aritmetika", color: "#4ade80" }]
                  }
                ]
              }
            }
          }
        },
        responses: {
          "200": { description: "PDF binary", content: { "application/pdf": { schema: { type: "string", format: "binary" } } } },
          "400": { description: "Invalid payload", content: { "application/json": { schema: { \$ref: "#/components/schemas/ErrorResponse" } } } },
          "429": { description: "Rate limit exceeded" },
          "500": { description: "Generation error" }
        }
      }
    }
  },
  components: {
    schemas: {
      ScoresheetBody: {
        type: "object",
        required: ["columns", "rows"],
        properties: {
          name:          { type: "string", description: "Subject/sheet name shown in the title" },
          academicYear:  { type: "string", example: "2024/25" },
          exportColumns: { type: "array", items: { oneOf: [{ type: "string" }, { type: "number" }] }, description: "Column IDs to include (defaults to all visible)" },
          columns: {
            type: "array",
            items: {
              type: "object",
              required: ["id", "name"],
              properties: {
                id:        { oneOf: [{ type: "string" }, { type: "number" }] },
                name:      { type: "string" },
                type:      { type: "string", description: "'formula' columns are bold in primary color" },
                isHidden:  { type: "boolean" },
                maxPoints: { type: "number", nullable: true },
                formula:   { type: "string" }
              }
            }
          },
          rows: {
            type: "array",
            items: {
              type: "object",
              properties: {
                studentName:   { type: "string" },
                indexNumber:   { type: "string" },
                computedCells: { type: "object", additionalProperties: true }
              }
            }
          }
        }
      },
      StatsBody: {
        type: "object",
        required: ["subject", "stats"],
        properties: {
          subject: {
            type: "object",
            required: ["name", "code"],
            properties: {
              name:             { type: "string" },
              code:             { type: "string" },
              absenceThreshold: { type: "number" }
            }
          },
          stats: {
            type: "object",
            required: ["perStudent", "perSession", "totalSessions"],
            properties: {
              totalSessions: { type: "number" },
              totalStudents: { type: "number" },
              perStudent: {
                type: "array",
                items: {
                  type: "object",
                  required: ["count"],
                  properties: {
                    count:          { type: "string" },
                    lastName:       { type: "string" },
                    firstName:      { type: "string" },
                    smer:           { type: "string" },
                    indexNumber:    { type: "string" },
                    enrollmentYear: { type: "string" }
                  }
                }
              },
              perSession: {
                type: "array",
                items: {
                  type: "object",
                  required: ["sessionNumber", "count"],
                  properties: {
                    sessionNumber: { type: "string" },
                    count:         { type: "string" }
                  }
                }
              }
            }
          },
          matrix: {
            type: "object",
            properties: { enrolledCount: { type: "number" } }
          }
        }
      },
      AttendancesBody: {
        type: "object",
        required: ["subject", "attendances"],
        properties: {
          subject: {
            type: "object",
            required: ["name", "code"],
            properties: { name: { type: "string" }, code: { type: "string" } }
          },
          attendances: {
            type: "array",
            items: {
              type: "object",
              required: ["recordedAt"],
              properties: {
                recordedAt: { type: "string", format: "date-time" },
                student: {
                  type: "object",
                  properties: {
                    id:             { type: "number" },
                    lastName:       { type: "string" },
                    firstName:      { type: "string" },
                    smer:           { type: "string" },
                    indexNumber:    { type: "string" },
                    enrollmentYear: { type: "string" }
                  }
                },
                session: {
                  type: "object",
                  properties: {
                    sessionNumber: { type: "number" },
                    sessionType:   { type: "string" }
                  }
                }
              }
            }
          }
        }
      },
      FormsBody: {
        type: "object",
        required: ["questions", "responses"],
        properties: {
          formTitle: { type: "string" },
          questions: {
            type: "array",
            items: {
              type: "object",
              required: ["id", "label"],
              properties: {
                id:    { oneOf: [{ type: "string" }, { type: "number" }] },
                label: { type: "string" }
              }
            }
          },
          responses: {
            type: "array",
            items: {
              type: "object",
              required: ["submittedAt", "answers"],
              properties: {
                submittedAt: { type: "string", format: "date-time" },
                answers:     { type: "object", additionalProperties: true }
              }
            }
          }
        }
      },
      SessionsBody: {
        type: "object",
        required: ["subjectName", "sessions"],
        properties: {
          subjectName: { type: "string" },
          exportedAt:  { type: "string", format: "date-time" },
          sessions: {
            type: "array",
            items: {
              type: "object",
              required: ["id", "sessionNumber", "sessionType", "date"],
              properties: {
                id:            { type: "number" },
                sessionNumber: { type: "number" },
                sessionType:   { type: "string" },
                date:          { type: "string", format: "date-time" }
              }
            }
          }
        }
      },
      QuestionBankBody: {
        type: "object",
        required: ["title", "questions"],
        properties: {
          title:          { type: "string" },
          exportedAt:     { type: "string", format: "date-time" },
          includeAnswers: { type: "boolean", default: false },
          questions: {
            type: "array",
            items: {
              type: "object",
              required: ["id", "text", "type", "points", "options"],
              properties: {
                id:          { type: "number" },
                text:        { type: "string" },
                type:        { type: "string", enum: ["single", "multiple", "truefalse"] },
                points:      { type: "number" },
                explanation: { type: "string", nullable: true },
                options: {
                  type: "array",
                  items: {
                    type: "object",
                    required: ["text", "is_correct"],
                    properties: {
                      text:       { type: "string" },
                      is_correct: { type: "boolean" }
                    }
                  }
                },
                tags: {
                  type: "array",
                  items: {
                    type: "object",
                    required: ["name", "color"],
                    properties: {
                      name:  { type: "string" },
                      color: { type: "string" }
                    }
                  }
                }
              }
            }
          }
        }
      },
      ErrorResponse: {
        type: "object",
        properties: {
          error:   { type: "string" },
          details: { type: "object" }
        }
      }
    }
  },
  tags: [
    { name: "Scoresheet",     description: "Score table PDF generation" },
    { name: "Attendance",     description: "Attendance stats and list PDFs" },
    { name: "Forms",          description: "Form response PDFs" },
    { name: "Sessions",       description: "Teaching session list PDFs" },
    { name: "Question Bank",  description: "Question bank PDFs" }
  ]
};

SwaggerUIBundle({
  spec,
  dom_id: "#swagger-ui",
  deepLinking: true,
  presets: [SwaggerUIBundle.presets.apis, SwaggerUIBundle.SwaggerUIStandalonePreset],
  layout: "BaseLayout",
  tryItOutEnabled: true,
  displayRequestDuration: true,
  filter: true,
});

(async function () {
  const badge  = document.getElementById('t-status');
  const dot    = document.getElementById('t-dot');
  const title  = document.getElementById('t-htitle');
  const time   = document.getElementById('t-htime');
  const hstatus = document.getElementById('h-status');
  try {
    const res  = await fetch('/api/health');
    const data = await res.json();
    const ok   = res.ok && data?.status === 'ok';
    if (badge)   { badge.textContent = ok ? 'UP' : 'DEGRADED'; badge.classList.add(ok ? 'ok' : 'fail'); }
    if (dot)     dot.classList.add(ok ? 'ok' : 'fail');
    if (title)   title.textContent = ok ? 'All systems operational' : 'Service degraded';
    if (time)    time.textContent  = data?.ts ? new Date(data.ts).toLocaleString() : '-';
    if (hstatus) hstatus.textContent = ok ? 'healthy' : 'degraded';
  } catch {
    if (badge)  { badge.textContent = 'DOWN'; badge.classList.add('fail'); }
    if (dot)    dot.classList.add('fail');
    if (title)  title.textContent = 'Health endpoint unavailable';
  }
})();
</script>
</body>
</html>`;
