# CSV import/export audit

Datum: 2026-08-08

## Zaključak

U `tapiz-lms` postoje tri stvarna CSV produkciona toka:

1. CSV roster import studenata za faculty managera.
2. CSV bulk import ocena u scoresheet.
3. CSV export ocena za spoljne SIS/institucionalne integracije.

Postojao je i četvrti, lokalni CSV export analitičkih chart podataka. Bio je
rasut kao po jedno dugme u Weekly trend i Heatmap kartici, bez backend rute,
bez interoperabilnog ugovora i bez PDF/Excel ekvivalenta u istom UX kontekstu.
Uklonjen je u ovom patchu. PDF i print akcije na Analytics stranici ostaju
grupisane, a scoresheet PDF/Excel ostaje u postojećem `ExportDropdown` meniju.

## Inventar

| Tok | UX lokacija | Klijent / servis | Backend | Odluka |
|---|---|---|---|---|
| Analytics CSV | `apps/web/src/pages/assistant/analitika/AnalyticsPage.tsx`, ranije dugmad u `trend` i `heatmap` karticama | Raniji lokalni `features/analytics/utils/exportCsv.ts`; generisao mali flat CSV u browseru | Nema API rute ni SDK metode | Uklonjeno: dve duplirane akcije nisu imale jasnu interoperabilnu vrednost; PDF i print ostaju na vrhu analitike |
| Roster import | `/faculty-manager/students`, `FMStudentsPage` → `StudentImportDialog` | `features/facultyManager/hooks/useStudentImport.ts` → `@tapizlabs/sdk/admin` → `adminService.previewStudentImport` / `commitStudentImport` | `POST /admin/students/import/preview` i `POST /admin/students/import/commit`; `StudentImportService`, `studentRowValidation`, shared `parseCsv` | Zadržati: bulk provisioning fakultetskog rostera, dry-run preview i commit su poslovno potrebni |
| Bulk grade import | `/assistant/score-sheets`, `ScoreSheetsPage` → scoresheet `ExportDropdown` → `BulkGradeImportDialog` | `features/grades/hooks/useBulkGradeImport.ts` → `@tapizlabs/sdk/grades` → multipart preview + JSON commit | `POST /score-sheets/bulk-grade-import/preview` i `/commit`; `BulkGradeImportService`, `gradeRowValidation`, shared `parseCsv` | Zadržati: CSV je ulaz za masovni unos ocena; preview i zaključavanje štite od pogrešnog upisa |
| SIS grade export | Nema web UX-a; namenjeno spoljnim sistemima | Generisani TS `IntegrationApi` postoji, ali nema ručno izloženu web facade metodu; `clientTargets: []` namerno sprečava Android/UI surface | `GET /integrations/v1/grades/export`, API-key `grades:read`; `IntegrationService` + `stringifyCsv` | Zadržati: eksplicitna interoperabilnost i spreadsheet-ready download, nije zamena za PDF/Excel |

## CSV pomoćni kod i lažni pozitivni nalazi

- `apps/api/src/shared/csv.ts` je zajednički RFC4180-ish parser/serializer za
  zadržane import tokove i SIS export. Nije duplikat koji treba ukloniti.
- `features/knowledge/.../utils.ts` koristi `parseTagsCsv`/`getTagsCsv` za
  tekstualno uređivanje liste tagova u pitanju; to nije file CSV import/export.
- `features/storage-admin/components/StorageFileTypeEditPanel.tsx` koristi
  comma-separated tekst za ekstenzije i MIME tipove; to je forma za listu
  vrednosti, ne CSV download/upload.
- `apps/android` i `apps/android-admin` nemaju funkcionalan CSV import/export.
  Njihove `csv_export` reference su plan-katalog/feature-label tekstovi, a
  onboarding pominjanje CSV-a je samo pravni/marketing copy.
- Question-bank import/export koristi JSON/PDF, ne CSV. `.tapizdoc`/`.tapizdeck`
  archive import takođe nije CSV.

## Razlika prema PDF/Excel exportu

- PDF pozivi idu iz browsera preko `apps/web/src/lib/exportApi.ts` ka
  `tapiz-services/pdf`; cilj je paginiran, print-friendly i lokalizovan
  dokument. Analytics PDF je u `features/analytics/hooks/usePdfExport.ts`.
- Excel pozivi idu direktno iz browsera preko SDK facade-a ka
  `tapiz-services/excel`; cilj je strukturirani workbook. Scoresheet Excel je
  `packages/sdk/typescript/src/resources/score-sheets/excelService.ts`, a
  forms/exam tokovi imaju zasebne Excel rute.
- CSV je tekstualni format za mašinsku razmenu ili bulk ulaz. Ne treba ga
  mešati sa PDF/Excel prezentacionim exportima niti uklanjati iz roster/grade
  import ili SIS integracionih ugovora.
- Scoresheet već grupiše PDF i Excel u
  `apps/web/src/features/scoresheet/components/sheet/ExportDropdown.tsx`;
  import akcije su u istom naprednom meniju jer su operacije nad tabelom, ne
  presentation export formati.

## Otvoreno licensing pitanje

`csv_export` i dalje postoji u `apps/api/src/Domain/plan/planCatalog.ts`, web
plan modelima i Android feature labelama. Nakon uklanjanja Analytics CSV akcije
više nema jasnog web UI potrošača tog feature ključa. Ne uklanjati ga u ovom
patchu jer bi to menjalo plan-katalog i može uticati na buduće ili eksterno
konfigurisane entitlements. Product odluka treba da bude jedna od sledećih:

- ukloniti `csv_export` iz svih plan-kataloga ako CSV nije monetizovana
  capability; ili
- vezati ga za jasno definisan, korisnički potreban export, uz eksplicitno
  `requiredFeatures` ponašanje.

## Izmene u ovom patchu

- Uklonjena su dva Analytics CSV dugmeta i import lokalnog CSV helpera.
- Obrisana je mrtva `features/analytics/utils/exportCsv.ts` implementacija.
- Uklonjeni su sada nekorišćeni CSV i18n ključevi iz svih pet web locale-a.
- Nisu menjani API ugovori, API rute, SDK generated fajlovi, Android klijenti,
  roster import, bulk grade import ni SIS CSV export.

