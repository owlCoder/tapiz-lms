<p align="center">
  <img src="docs/logo.svg" alt="Tapiz LMS logo" width="96" height="96">
</p>

<h1 align="center">Tapiz LMS</h1>

<p align="center">
  Attendance, points, materials, quizzes and deadlines for a whole semester.<br>
  Open source, for schools, faculties and universities.<br>
  By <a href="https://stative.nl">Stative Software Solutions</a>.
</p>

<p align="center">
  <a href="LICENSE"><img alt="License: AGPL-3.0" src="https://img.shields.io/badge/license-AGPL--3.0-3d5a80?labelColor=101112"></a>
  <img alt="Node.js 24" src="https://img.shields.io/badge/Node.js-24-3d5a80?labelColor=101112">
  <img alt="React 19" src="https://img.shields.io/badge/React-19-3d5a80?labelColor=101112">
  <img alt="MySQL 8.4" src="https://img.shields.io/badge/MySQL-8.4-3d5a80?labelColor=101112">
</p>

<p align="center">
  <a href="#screenshots">Screenshots</a> ·
  <a href="#features">Features</a> ·
  <a href="#development">Development</a> ·
  <a href="#running-your-own-instance">Self-hosting</a> ·
  <a href="#contributing">Contributing</a>
</p>

![Score table with a bar under every score and the class average](docs/screenshots/scoresheet.png)

## Screenshots

| Sign in | Teacher overview |
| --- | --- |
| ![Sign-in page](docs/screenshots/login.png) | ![Teacher overview with attendance and students at risk](docs/screenshots/overview.png) |

| Student overview | A student's points |
| --- | --- |
| ![Semester timeline, deadlines and subjects](docs/screenshots/student.png) | ![Points per part and what is missing for a grade](docs/screenshots/grades.png) |

| Attendance analytics | Search (Ctrl+K) |
| --- | --- |
| ![Attendance analytics](docs/screenshots/analytics.png) | ![Search across pages, students and subjects](docs/screenshots/search.png) |

**Dark theme**

![Score table in the dark theme](docs/screenshots/scoresheet-dark.png)

## Features

**Teaching**

- Subjects with materials, announcements, a weekly plan, office hours and teams.
- Attendance by QR code, shown by the teacher or by the student, or entered by hand.
- Score tables with your own columns and formulas, pass thresholds, an edit history
  and export to PDF and Excel. Results can be hidden until you publish them.

**Assessment**

- Quizzes with question banks, practical tasks with grading queues, exam sittings
  with registration, printable exam papers, flashcards and forms.

**Authoring and planning**

- Documents and presentations written inside the product.
- Agenda, academic calendar, course design and course health.

**Institutions**

- Universities, faculties, departments and study programmes.
- Roles: student, teaching staff, faculty coordinator and administrator.

**Comfort and safety**

- Serbian (Latin and Cyrillic), English, French and Hungarian, light and dark
  theme, usable on a phone.
- Two-factor sign-in, a self-hosted [ALTCHA](https://altcha.org) proof of work
  against bots and an audit log.
- No plans and no paid features.

## Development

You need Node.js 24 and Docker with the Compose plugin.

```sh
git clone https://github.com/owlCoder/tapiz-lms
cd tapiz-lms
npm install
node ops/local-mysql/init-env.mjs          # once: passwords for Docker
node ops/local-mysql/init-api-env.mjs      # once: ops/local-mysql/api.env with fresh secrets
docker compose --env-file ops/local-mysql/.env -f ops/local-mysql/compose.yaml up -d
(cd apps/api && set -a && . ../../ops/local-mysql/api.env && set +a && npm run db:migrate && npm run seed:demo)
npm run build --workspace=@stative/ui && npm run build --workspace=@stative/sdk
npm run dev:local --workspace=apps/api     # API on http://localhost:3001
npm run dev:local --workspace=apps/web     # web on http://localhost:5173
```

The demo data is invented. Its accounts share the password `DemoLozinka123!`:

| Role | Email |
| --- | --- |
| Teaching staff | `asistent@demo.tapiz.local` |
| Student | `student01@demo.tapiz.local` |
| Faculty coordinator | `uprava@demo.tapiz.local` (sets up two-factor sign-in first) |

`seed:demo` refuses to run against a production database. More about the local
stack, including file storage: [ops/local-mysql/README.md](ops/local-mysql/README.md).

### Layout

| Path | Contents |
| --- | --- |
| `apps/api` | REST API: Hono, Drizzle, MySQL and Valkey. Runs on Vercel and as a Node server. |
| `apps/web` | React, TypeScript and Vite. |
| `apps/android`, `apps/android-admin` | Android clients in Kotlin and Compose. |
| `packages/ui` | Design system. |
| `packages/sdk` | API client generated from the OpenAPI contract, and its generator. |
| `services/pdf`, `services/excel`, `services/mail` | Companion services, one deployment each. File storage is part of `apps/api`. |
| `packages/service-kit` | Code the companion services share. |

The web app calls the API only through the SDK. API contracts are the source of
truth for routing, OpenAPI and the SDK; generated code is never edited by hand.
Start with [MAP.md](MAP.md).

### Checks

```sh
npm run typecheck --workspace=apps/api && npm run lint --workspace=apps/api && npm test --workspace=apps/api
npm test --workspace=@stative/sdk
npm run lint --workspace=apps/web && npm run typecheck --workspace=apps/web && npm test --workspace=apps/web
npm run audit:locales --workspace=apps/web && npm run audit:cycles --workspace=apps/web
npm run generate:contracts:ts:check        # OpenAPI and SDK match the contracts
```

Schema changes: edit `apps/api/src/Infrastructure/db/schema/`, run
`npm run db:generate --workspace=apps/api -- --name <change>`, review the SQL in
`apps/api/drizzle/` and apply it with `npm run db:migrate`.

## Running your own instance

The web app is a static build. The API needs MySQL 8.4 (or a compatible service)
and Valkey.

| Variable | Meaning |
| --- | --- |
| `DB_HOST`, `DB_PORT`, `DB_USER`, `DB_PASSWORD`, `DB_NAME`, `DB_SSL` | The database. |
| `VALKEY_URL` | Cache, sessions and the attendance and quiz buffers. |
| `JWT_SECRET`, `JWT_REFRESH_SECRET` | Session secrets, `openssl rand -hex 32` each. |
| `CLIENT_URL` | The address people use. |
| `ALLOWED_STUDENT_EMAIL_SUFFIXES` | Who may register, default `ac.rs,edu.rs`. |
| `ALTCHA_HMAC_KEY` | Turns on the bot check, `openssl rand -hex 32`. |
| `CRON_SECRET` | Protects the scheduled jobs. |
| `SUPER_ADMIN_EMAIL`, `SUPER_ADMIN_PASSWORD` | Read by `npm run seed:admin`, which creates the first administrator. |
| `VITE_TAPIZ_REST_API_URL` | Web build: the address of the API. |

The full list is in [apps/api/.env.example](apps/api/.env.example). Scheduled
jobs (attendance and quiz flush, digests, retention) are run by the workflows in
`.github/workflows`; on your own server, call the same endpoints with
`CRON_SECRET`.

**Companion services.** Storing uploaded files, documents and slides, sending
email and PDF and Excel export are done by separate services in
[`services/`](services/). Each one is deployed on its own, and the rest of the
product works without them.

**Personal data.** Whoever runs an instance decides what happens with the data in
it. Before you open it to students, replace the privacy policy and the terms of
use with your own.

## Contributing

Bug reports, ideas and pull requests are welcome. Start with
[CONTRIBUTING.md](CONTRIBUTING.md). Report vulnerabilities privately, as
described in [SECURITY.md](SECURITY.md). Changes are listed in the
[changelog](CHANGELOG.md).

The `rs.tapizlabs.*` application ids are technical identifiers kept from the
earlier name.

## License

[GNU AGPL-3.0](LICENSE). If you run a modified version as a service, you have to
offer its source to the people who use it. The design system and the API client
are under the MIT license. The names and logos are not covered; see
[NOTICE](NOTICE).
