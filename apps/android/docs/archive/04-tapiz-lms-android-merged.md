# 04 — Tapiz LMS Android: spojena student + asistent app

> **ARHIVIRANO (2026-06-22).** Ovo je originalni plan spajanja student+asistent app-a,
> sada u potpunosti realizovan u kodu. Čuva se kao istorijski zapis odluka; **nije**
> aktuelna specifikacija. Za živo stanje vidi `README.md`, `CLAUDE.md`, `MAP.md` i `docs/PROJECT_MEMORY.md`.

> Plan implementacije. Repo: `tapiz-lms-student-android/`. Cilj: jedna **role-aware** native
> Android app (student + asistent) sa pravim feature gatingom, preimenovana u `rs.tapizlms.app`.
> Backend (`tapiz-rest-api`) i svi endpoint-i već postoje — **bez izmena backenda**.

## 0. Kontekst i odluke

- App **nije** na Play Store → bezbedno menjamo `applicationId` (`site.tapiz.student` → `rs.tapizlms.app`).
- Trenutno: ~12.2k LOC Kotlin, feature-complete **student** klijent. Dizajn-kit (theme, Glass*,
  Charts, TopBar, SheetOverlay, Skeleton, StateViews, Stepper, navigation, Retrofit/DI scaffold,
  auth) = ~3.5k LOC **reuse**.
- Auth model već nosi `role: String?` (`data/model/AuthModels.kt`) → grananje po role je jeftino.
- **Android trenutno nema NIKAKAV feature gating** (0 referenci) — uvodi se kao nov shared sloj
  koji pokriva i postojeće studentske ekrane (poravnanje sa webom).
- Heavy edit (quiz/forms builder, scoresheet grid edit, documents, analitika compare, reports/PDF)
  ostaje **web-only**. U appu su te stvari read-only pregledi ili izostaju.

## 1. Identitet aplikacije

| Stavka | Staro | Novo |
|---|---|---|
| `applicationId` / `namespace` | `site.tapiz.student` | `rs.tapizlms.app` |
| Package root | `site.tapiz.student` | `rs.tapizlms.app` |
| App label | „Tapiz Student" | „Tapiz LMS" |
| Deep link scheme | `tapizstudent://` | `tapizlms://` |
| `versionName` / `versionCode` | `1.2.0` | `2.0.0` / bump |

Tačke za izmenu pri renameu: `app/build.gradle(.kts)` (`applicationId`, `namespace`),
`AndroidManifest.xml` (label, deep link `intent-filter`, `FileProvider` `authorities`),
`res/xml/file_paths.xml` (ako referiše authority), `strings.xml` (app_name, about),
backend deep-link e-mail: `request-password-reset` (`APP_RESET_URL` → `tapizlms://reset-password`),
IDE „Rename package" za ceo `site.tapiz.student` → `rs.tapizlms.app`.

## 2. Feature matrica

Legenda: 🟢 pun (akcije) · 🔵 pregled (read-only/search) · ⚪ web-only · ✅ već postoji.

### Student (deli infrastrukturu — bez novog rada, sem gatinga)
auth ✅ · home/dashboard (ring) ✅ · predmeti view ✅ · prisustvo + QR skener check-in ✅ ·
kviz (rad) ✅ · poeni read ✅ · vesti ✅ · profil ✅ · podešavanja (2FA/sesije/about) ✅ ·
notifikacije ✅ · pretraga ✅.

### Asistent (novo)

| Feature | Tier | Šta tačno | Endpoint(i) | Gate |
|---|---|---|---|---|
| Dashboard | 🟢 | moji predmeti, brze akcije, brojevi | `GET /subjects/my` | — |
| Predmeti | 🟢 | lista (aktivni/arhivirani), detalj, izmena (malo polja), arhiva/dearhiva | `/subjects/my`, `/my/inactive`, `PATCH /:id`, `DELETE /:id`, `PATCH /:id/activate` | — |
| Studenti na predmetu | 🟢 | lista, upis (search dostupnih), ispis, bulk upis | `/:id/students`, `/:id/available-students`, `POST /:id/enroll`, `/:id/enroll-bulk`, `DELETE /:id/enroll/:sid` | — |
| Prisustvo (ručno) | 🟢 | prisutan/izostao (single+bulk), pregled po sesiji, brisanje | `POST /attendance/manual`, `/manual-bulk`, `GET /attendance/by-session/:id`, `/all`, `DELETE /attendance/:id` | — |
| Sesije + QR | 🟢 | generiši QR za sesiju, rotacija, aktivne, lista, invalidate | `POST /sessions/generate`, `/rotate/:id`, `GET /sessions/active`, `GET /sessions`, `POST /sessions/invalidate` | — |
| Poeni (scoresheet) | 🔵 | mobile kartice + search po studentu, read-only ćelije (nema grid) | `GET /score-sheets?subjectId`, sheet detail | — |
| Forme | 🔵 | lista, detalj, pregled odgovora + statistika | `GET /forms`, `/:id`, `/:id/responses`, `/:id/response-stats` | `forms` |
| Analitika prisustva | 🔵 | brzi grafici (reuse `Charts.kt`) | `GET /attendance/stats`, `/matrix` | `analytics` |
| Vesti / materijali | 🔵 | pregled + download (reuse student) | postojeće | `materials` |
| Licenca (Postavke) | 🔵 | kartica u podešavanjima: plan, status/važenje, šta je uključeno — **samo asistenti** | `GET /license/current` + `/plan/catalog` | — |

### ⚪ Web-only (svesno izostaje)
quiz/knowledge builder · forms builder + edit odgovora · scoresheet grid edit / bulk import / kolone / transfer ·
analitika compare (predmet/sesija) + deep trendovi · documents · reports/PDF eksport.

## 3. Feature gating (nov shared sloj)

Replikacija weba `usePlan()`:

1. **Plan resolve:** `effectivePlan = licenseSnapshot.plan ?? user.plan ?? "starter"`.
   - `GET /license/current` (samo ne-`super_admin` sa `facultyId || universityId`).
   - JWT plan kao fallback.
2. **Katalog:** `GET /plan/catalog` (plan → `features: string[]`) + hardkodovan `FALLBACK_PLAN_CATALOG`.
3. `hasFeature(key) = features.contains("*") || features.contains(key)`.
4. UI: gated stavka koja nije u planu → **vidljiva ali zaključana** (sivo `txt-4` + lock ikona),
   tap → `UpsellSheet` (SheetOverlay). Ne sakrivati.

Feature ključevi (backend `requireFeature`): `notifications`, `materials`, `quizzes`, `forms`,
`posts`, `analytics`, `documents`, `practical_activities`.

`EffectiveLicenseSnapshot` polja (izvor i za License karticu §Faza 5): `plan`, `status`
(`unused`/`active`/`revoked`/`expired`/`deactivated`/`none`), `licenseActive`, `licenseExpiresAt`,
`isTrial`, `graceUntil`, `licenseKey?`.

> ⚠️ Pošto trenutni student app to ne gate-uje, uvođenje gatinga može zaključati stavke koje
> starter student sad vidi (notifications/materials/quizzes). To je **namerno poravnanje sa webom**.

## 4. Faze implementacije

### Faza 0 — Rename + role-aware shell
- IDE rename package + `applicationId`/`namespace` → `rs.tapizlms.app` (tabela §1).
- `AndroidManifest`, `FileProvider` authority, deep link `tapizlms://`, label, `versionName 2.0.0`.
- Posle login-a čitaj `role` → `NavHost` bira **student graf** vs **asistent graf** + zaseban
  asistent bottom nav. Reuse postojeći `ui/navigation`.
- **Deliverable:** app se builda pod novim id-jem; asistent login vodi na (prazan) asistent graf.

### Faza 1 — Shared gating sloj
- `data/remote`: `PlanApi` (`/plan/catalog`), `LicenseApi` (`/license/current`).
- `data/repository/EntitlementsRepository`: resolve `effectivePlan` + `Set<String> features`;
  `TtlCache` (~5min, kao profil); invalidate na logout.
- `LocalEntitlements` (CompositionLocal) sa `hasFeature(key)`.
- DS: `LockBadge` + `LockableNavItem` (sivo + lock, po uzoru na web `DesktopSidebarNavItem`) +
  `UpsellSheet`.
- Retrofit interceptor: **403** „nije dostupno na X planu" → mapiraj u lock state, ne u grešku.
- **Deliverable:** `hasFeature` dostupan svuda; lock UI komponente spremne.

### Faza 2 — Data sloj (asistent)
- Retrofit servisi + DTO + repozitorijumi za sve endpoint-e iz §2 (subjects, sessions/QR,
  attendance, scoresheet, forms). Reuse postojeći scaffold/DI obrazac.
- **Deliverable:** repozitorijumi pokriveni, mapirani DTO modeli.

### Faza 3 — Predmeti + studenti (🟢)
- `ui/assistant/subjects`: lista (tab Aktivni/Arhivirani), detalj (`code · academicYear · smer`),
  edit u `SheetOverlay` (malo polja), arhiva (`DELETE /:id`) / dearhiva (`PATCH /:id/activate`).
- Upis/ispis: search dostupnih (`/:id/available-students`), single + bulk add, unenroll.
- **Deliverable:** pun CRUD predmeta + upravljanje studentima.

### Faza 4 — Prisustvo + QR (🟢)
- `ui/assistant/attendance`: sesije po predmetu, ručni unos (prisutan/izostao toggle lista + bulk),
  pregled po sesiji, brisanje.
- `ui/assistant/qr`: **generiši QR** (dep `com.google.zxing:core`, render bitmap iz tokena),
  rotacija, aktivne sesije.
- **Deliverable:** QR kreiranje sa telefona + ručno prisustvo.

### Faza 5 — Read-only pregledi (🔵, gated)
- `ui/assistant/scores`: scoresheet **mobile kartice** (po studentu) + search, read-only ćelije.
- `ui/assistant/forms`: lista → detalj → odgovori + statistika (gate `forms`).
- `ui/assistant/analytics`: brzi grafici prisustva (gate `analytics`, reuse `Charts.kt`).
- `ui/settings` **License kartica (samo asistenti)**: render iz `EntitlementsRepository`
  (snapshot + katalog, Faza 1 — bez novog fetch-a):
  - **Plan** (`starter`/`pro`/`institution`) + `isTrial` chip ako probni.
  - **Status/važenje:** `status` (`active`/`expired`/`revoked`/`none`…) + `licenseExpiresAt`
    (formatiran `core/DateFormat`); ako `graceUntil` → „grejs period do …".
  - **Šta je uključeno:** lista `features` iz kataloga za taj plan (npr. analitika, forme,
    materijali, kvizovi…), čovekoljubivi nazivi; `"*"` → „sve funkcionalnosti".
  - Vidljivost: samo `role == assistant`; reuse postojeći settings ekran obrazac (kao AboutScreen).
- **Deliverable:** pregledi heavy stvari + asistentska licenca u postavkama, bez paljenja kompjutera.

### Faza 6 — Gating retrofit + polish
- Primeni `requiredFeature` na postojeće student ekrane (`notifications`, `materials`, `quizzes`).
- Asistent dashboard, empty/lock state-ovi, About/verzija, ikonice/launcher (label provera).
- **Deliverable:** konzistentan gating kroz ceo app + polish.

## 5. Struktura paketa (ciljna)

```
rs.tapizlms.app/
  core/                 ← shared (DateFormat, util)
  data/
    remote/             ← + PlanApi, LicenseApi, asistent API-jevi
    repository/         ← + EntitlementsRepository, asistent repozitorijumi
    model/              ← + asistent DTO
  ui/
    auth/               ← shared
    components/         ← shared dizajn-kit (+ LockBadge, UpsellSheet)
    navigation/         ← role-aware (student vs asistent graf)
    student/            ← postojeći ekrani (preimenovani iz trenutnih ui/*)
    assistant/          ← subjects, attendance, qr, scores, forms, analytics, dashboard
    theme/              ← shared
```

## 6. Zavisnosti
- `com.google.zxing:core` (QR enkodiranje za Fazu 4). Skeniranje (CameraX+ML Kit) već postoji.

## 7. Provere
```bash
env -u ANDROID_HOME ./gradlew assembleDebug
```
- Test na uređaju: login kao **student** i kao **asistent**.
- Test sa **starter** vs **pro/institution** nalogom → provera lock state-ova i 403 fallbacka.

## 8. Rizici
1. Gating menja postojeći student UX (zaključava notifications/materials/quizzes na starteru) —
   namerno poravnanje sa webom; potvrditi pre Faze 6.
2. `analytics`/`forms` 403 → mora graciozan lock fallback, ne crash/toast greška.
3. `licenseService.current` uslov: samo ne-`super_admin` sa faculty/university (isto kao web).
4. Mapiranje scoresheet kolone/ćelije u kartični prikaz (nema grid).
5. Package rename može da promaši `FileProvider` authority / deep link — proveriti download
   priloga i reset-password deep link posle Faze 0.

## 9. Procena
- Novi kod ≈ 5.5–6k LOC (+ gating ~600–800), uz ~3.5k reuse → app ≈ 9–11k LOC.
- ~50–60% novog rada u odnosu na inicijalni student app → realno **4–6 fokusiranih sesija**.

---

> Napomena: student **PWA** (iOS, isti android UI, zaseban web projekat) je odvojena inicijativa —
> nije deo ovog plana.
