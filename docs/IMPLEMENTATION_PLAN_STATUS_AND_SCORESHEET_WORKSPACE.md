# Plan implementacije: status integracija i Scoresheet workspace

Status dokumenta: **implementirano i verifikovano; dokument je istorijski plan**

Datum pregleda: 2026-08-09

Obuhvat: `tapiz-lms` (`apps/api`, `apps/web`, `packages/sdk/typescript`) i minimalne zavisne izmene u `tapiz-services/mail`

Implementacija je završena u izdanju `2.090826-w`. Kanonsko trenutno stanje je u API `system` ugovorima, web `features/status` i `features/scoresheet`; sekcije ispod ostaju kao zapis odluka i prvobitnog plana, pa njihove formulacije u budućem vremenu nisu trenutni backlog.

## 1. Ciljevi

1. Proširiti postojeću javnu LMS status stranicu tako da jasno prikaže stanje:
   - LMS aplikacije i baze,
   - e-pošte,
   - storage-a,
   - PDF servisa,
   - Excel servisa,
   - kalendara.
2. Uvesti stabilan API ugovor za `operational`, `degraded`, `unavailable` i `unknown`, bez mešanja status stranice sa deploy readiness proverom.
3. Definisati ponašanje LMS-a kada je pojedina zavisnost nedostupna, tako da kvar izvoza, e-pošte ili storage-a ne izgleda kao potpuni pad LMS-a.
4. Preurediti Scoresheet u Tapiz Docs/Sheets workspace: aplikacioni toolbar, ribbon, radna mreža koja zauzima raspoloživu visinu, tabovi tabela i pravi fullscreen režim.
5. Sačuvati postojeće scoresheet API ugovore, optimističko čuvanje, formule, filtere, verzije, import i export tokove.

## 2. Potvrđeno postojeće stanje

### 2.1 Status i integracije

- Javna ruta već postoji: `apps/web/src/app/routing/AppRoutes.tsx` registruje `/status`, a prikaz je u `apps/web/src/pages/public/StatusPage.tsx`.
- Status stranica trenutno prikazuje samo aplikaciju i bazu, kao binarni `ok/not ok` prikaz. Vreme „poslednje provere“ se formira u browseru pri renderu, a ne iz vremena serverskog uzorka.
- Web koristi `apps/web/src/features/dashboard/hooks/useHealthReadyQuery.ts`, koji direktno poziva SDK `apiClient`. Novi rad treba da ide kroz `@tapizlabs/sdk/system`.
- `GET /api/health/ready` u `apps/api/src/Presentation/routes/system/healthRoutes.ts` proverava bazu i Valkey. Namerno vraća `503` samo kada baza nije spremna; pad Valkey-a je degraded režim sa DB fallback-om.
- `GET /api/health` je poseban, javni warm-up alias registrovan pre health routera. Ne treba ga preuređivati niti pokušavati da se aktivira trenutno nedostižni `healthFull` ugovor.
- API `.env.example` već navodi `MAIL_SERVICE_URL`, `STORAGE_SERVICE_URL`, `PDF_SERVICE_URL` i `EXCEL_SERVICE_URL`. Komentar pominje `/api/status`, ali takva ruta trenutno ne postoji. Plan koristi postojeće promenljive i ispravlja komentar.
- Postojeći utility servisi već nude javne probe:
  - mail: `tapiz-services/mail/src/app.ts`, `GET /api/health`, samo liveness;
  - storage: `tapiz-services/storage/src/routes/opsRoute.ts`, `GET /api/ready`, stvarno proverava storage bazu i default provider;
  - PDF: `tapiz-services/pdf/src/app.ts`, `GET /api/health`, liveness;
  - Excel: `tapiz-services/excel/src/app.ts`, `GET /api/health`, liveness.
- PDF i Excel export se pozivaju direktno iz browsera. Scoresheet Excel ide kroz `packages/sdk/typescript/src/resources/score-sheets/excelService.ts`, a PDF kroz `apps/web/src/features/scoresheet/hooks/useSheetMutations.tsx` i `apps/web/src/lib/exportApi.ts`/scoresheet export helper.
- Kalendar nije udaljeni servis. `apps/web/src/features/calendar/utils/ics.ts` i `downloadIcs.ts` lokalno generišu i preuzimaju RFC 5545 `.ics` fajl. Status stranica ne sme da ga predstavi kao Google/Microsoft integraciju niti da izmisli mrežni ping.

### 2.2 Scoresheet i Tapiz Docs obrazac

- `apps/web/src/pages/assistant/nastava/ScoreSheetsPage.tsx` trenutno istovremeno vodi page state, query-je, mutacije, modale i kompoziciju. Ima 300+ linija i treba da se vrati na page/container ulogu.
- `SheetGrid.tsx` već koristi `@tanstack/react-virtual`, sticky zaglavlje i navigaciju Enter/Tab, ali scroll prostor je statički ograničen na `maxHeight: 50vh`. Zato tabela ne koristi raspoloživu visinu.
- Tabele se biraju kroz gornji `SheetList`/`SegmentedTabs`; spreadsheet obrazac prirodnije traži donji tab strip uz statusnu traku.
- `SheetTableHeader.tsx` ima hardkodirane tekstove `Student` i `Indeks`; redizajn mora da ih prebaci u svih pet `scoresheet` locale fajlova.
- Auto-izbor prve tabele trenutno poziva `setState` tokom rendera u `ScoreSheetsPage.tsx`; prilikom refaktora to treba prebaciti u `useEffect` bez promene vidljivog ponašanja.
- Referentni Docs workspace je:
  - `apps/web/src/features/documents/components/DocumentsWorkspace.tsx`, jedan shell umesto više odvojenih kartica;
  - `apps/web/src/features/documents/components/DocumentEditor.tsx`, aplikacioni header, ribbon i Fullscreen API;
  - `apps/web/src/features/documents/components/documentsWorkspace.css`, visina izvedena iz viewporta;
  - `apps/web/src/features/documents/components/editor/RibbonTabs.tsx` i `documentRibbon.css`, stabilna ribbon geometrija.
- `@tapizlabs/ui` portaluje `ActionMenu`, `BaseModal`, `ConfirmDialog`, `SidePanel`, `Select` i toast u `document.body`. Ako samo unutrašnji scoresheet shell postane fullscreen element, ti portali mogu nestati iza browser fullscreen sloja. Scoresheet zato treba da fullscreen-uje `document.documentElement`, a workspace da vizuelno postane `fixed inset-0`.

## 3. Ključne arhitektonske odluke

### 3.1 Ne menjati `/health/ready`

`GET /api/health/ready` ostaje infrastrukturalna readiness proba. Kvar opcionog servisa ne sme da izazove `503`, restart deploymenta ili da LMS izgleda nespreman dok osnovni nastavni tokovi rade.

Dodaje se novi, javni i TypeScript-only ugovor:

`GET /api/health/status`

Ovaj endpoint je status snapshot za ljude i UI. Kada API može da sastavi snapshot, vraća `200` čak i ako su neke integracije nedostupne. Ako je sam API nedostupan, browser nema odgovor i status stranica to prikazuje kao nedostupan LMS, dok su ostale komponente `unknown`.

### 3.2 Statusi i zbirno stanje

Dozvoljena stanja svake komponente:

| Status | Značenje | UI ton |
|---|---|---|
| `operational` | Proba je uspela i merena sposobnost je dostupna. | success |
| `degraded` | Osnovna sposobnost radi, ali deo funkcije ili pomoćna zavisnost ne radi. | warning |
| `unavailable` | Merena sposobnost trenutno ne može da se koristi. | danger |
| `unknown` | Nema svežeg ili pouzdanog rezultata. Ne tvrditi da je servis pao. | neutral |

Zbirni `overall`:

1. `outage` ako API ili baza nisu dostupni;
2. `degraded` ako je core operativan, ali je najmanje jedna opciona integracija `degraded` ili `unavailable`;
3. `unknown` ako nema potvrđenog kvara, ali postoji `unknown` rezultat;
4. `operational` samo kada su sve merene komponente operativne.

### 3.3 Predloženi javni odgovor

Ugovor ostaje sirov health payload, bez standardnog poslovnog envelope-a, u skladu sa postojećim `healthLive` i `healthReady` odgovorima.

```json
{
  "overall": "degraded",
  "checkedAt": "2026-08-08T10:15:00.000Z",
  "staleAfterSeconds": 180,
  "components": {
    "api": { "status": "operational", "checkMode": "request", "detailCode": "responding" },
    "database": { "status": "operational", "checkMode": "readiness", "detailCode": "connected" },
    "cache": { "status": "degraded", "checkMode": "readiness", "detailCode": "db_fallback" },
    "email": { "status": "operational", "checkMode": "readiness", "detailCode": "smtp_reachable" },
    "storage": { "status": "operational", "checkMode": "readiness", "detailCode": "provider_reachable" },
    "pdf": { "status": "operational", "checkMode": "liveness", "detailCode": "service_responding" },
    "excel": { "status": "unavailable", "checkMode": "liveness", "detailCode": "service_unreachable" },
    "calendar": { "status": "operational", "checkMode": "built_in", "detailCode": "local_ics_export" }
  }
}
```

`detailCode` je stabilan tehnički enum. API ne vraća interne URL-ove, env stanje, exception tekst, SMTP host, provider identitet ni tajne. Web mapira kodove na lokalizovan korisnički tekst.

### 3.4 Način provere i cache

- API agregator poziva probe paralelno preko `Promise.allSettled`.
- Svaka udaljena proba ima timeout od 2 sekunde; ceo fan-out ne sme da čeka zbir timeouta.
- Snapshot se cache-ira 60 sekundi, uključujući neuspešan rezultat, da javno osvežavanje ne napravi request storm tokom incidenta.
- Storage nastavlja da koristi sopstveni petominutni cache skupe provider probe.
- Agregator koristi Valkey kada je dostupan i mali process-local single-flight/TTL fallback za toplu serverless instancu kada nije. Cache nikada nije uslov da status endpoint odgovori.
- `checkedAt` dolazi iz snapshot-a. Web ne sme da prikaže lokalno vreme rendera kao vreme serverske provere.
- Web polling: 60 sekundi; podatak stariji od `staleAfterSeconds` prelazi u `unknown` prikaz dok se pokušava nova proba.

### 3.5 Kalendar

Kalendar se prikazuje kao ugrađena sposobnost „Lokalni iCalendar izvoz“, sa `checkMode: built_in`. Njegov status potvrđuje da učitani web klijent ima lokalni export, ne da postoji udaljena Google Calendar ili Microsoft Calendar veza.

Degraded ponašanje:

- ako je API/baza dostupna, kalendarski prikazi i novo učitavanje događaja rade;
- ako API postane nedostupan, već učitani događaji mogu i dalje da se izvezu u `.ics` jer generisanje ne koristi mrežu;
- buduća dvosmerna Google/Microsoft sinhronizacija je zaseban OAuth/integration projekat i nije deo ovog plana.

## 4. Degraded-mode UX i API semantika

| Komponenta | Šta ostaje dostupno | Šta je pogođeno | API/UX ponašanje |
|---|---|---|---|
| E-pošta | LMS podaci, nastava i postojeće sesije | reset lozinke, slanje licenci, digest/obaveštenja i drugi mail delivery tokovi | Endpoint čija je primarna svrha slanje vraća strukturisani `503 EMAIL_UNAVAILABLE`. Post-commit obaveštenje ne poništava već uspešnu poslovnu promenu; beleži se neuspeh, a odgovor zadržava uspeh primarne operacije. Batch rute zadržavaju per-recipient `failed` rezultat. |
| Storage | tekstualni sadržaj, ocene, scoresheet, metadata koja je već u LMS bazi | upload i preuzimanje priloga, operacije koje zahtevaju stvarni objekat | Adapter greška se mapira na `503 STORAGE_UNAVAILABLE` i `Retry-After`. Ne upisivati DB red koji tvrdi da upload postoji. Kod delete toka zadržati postojeće pravilo storage-delete pre parent-row delete; pri padu storage-a ne obrisati parent i ne napraviti orphan. |
| PDF | rad u dokumentima, tabelama, izveštajima | generisanje PDF fajla | Ne blokirati editor/tabelu. Ako status eksplicitno kaže `unavailable`, PDF akcija je onemogućena sa objašnjenjem i linkom ka `/status`. Ako je stanje `unknown`, akcija ostaje dozvoljena i postojeći poziv daje lokalizovan fail toast. |
| Excel | kompletan scoresheet rad i čuvanje | `.xlsx` export | Ista semantika kao PDF. Kvar Excel servisa nikada ne zaključava grid. |
| Kalendar | lokalni `.ics` export već učitanih događaja | novo učitavanje kada je core API nedostupan | Ne prikazivati „external calendar outage“. Objasniti da je izvoz lokalan; učitavanje podataka prati core status. |
| Valkey | osnovni tokovi preko DB fallback-a | cache performanse i hot-path degradacija | `cache: degraded`, ali `/health/ready` ostaje healthy ako baza radi, kao i danas. |

Za status snapshot ne koristiti `503` za parcijalni kvar. Za poslovni endpoint koji ne može da završi traženu operaciju koristiti strukturisani `503`, ne generički `500` i ne lažni `200`.

## 5. Implementacija statusa po fazama

### Faza S1: mail readiness proba

Repo: `D:/data/tapiz/tapiz-services`

1. U `mail/src/app.ts` dodati javni `GET /api/ready` van `/api/mail/*` auth/rate-limit middleware-a.
2. U `mail/src/core/mailer.ts` ili novom `mail/src/core/readiness.ts` koristiti `getTransporter().verify()` sa kratkim timeoutom. Ne slati test poruku.
3. Odgovor je samo `{ status: "ready" | "not_ready", checks: { smtp: boolean } }`, bez exception teksta i konfiguracije.
4. Dodati route testove za uspeh, auth/transport failure i timeout. Liveness `/api/health` ostaje nepromenjen.
5. Deploy mail servisa ide pre LMS agregatora. Tokom rollout-a agregator može da tretira `404 /api/ready` kao `degraded` liveness-only rezultat, ali taj fallback se uklanja nakon potvrđenog deploy-a.

### Faza S2: API domen i probe

Repo: `D:/data/tapiz/tapiz-lms`

Predloženi novi fajlovi:

- `apps/api/src/Domain/ports/IIntegrationHealthProbe.ts`
- `apps/api/src/Application/services/system/IntegrationHealthService.ts`
- `apps/api/src/Infrastructure/health/HttpIntegrationHealthProbe.ts`
- `apps/api/tests/integrationHealthService.test.ts`

Izmene postojećih fajlova:

- `apps/api/src/Presentation/contracts/system/systemResponses.ts`: Zod enum-i i fiksna šema svih komponenti;
- `apps/api/src/Presentation/contracts/system/systemContracts.ts`: `healthStatusContract`, `GET /status`, public, `clientTargets: ["typescript"]`;
- `apps/api/src/Presentation/routes/system/healthRoutes.ts`: tanak handler koji poziva servis i koristi `respond()`;
- `apps/api/src/Infrastructure/di/services/buildInfraServices.ts` i `apps/api/src/Infrastructure/di/container.ts`: DI za probe/service;
- `apps/api/src/shared/config.ts`: centralizovan pristup postojećim URL promenljivama i timeout/TTL defaultima;
- `apps/api/.env.example`: ispraviti zastareli `/api/status` komentar i dokumentovati opcione `INTEGRATION_HEALTH_TIMEOUT_MS`/`INTEGRATION_HEALTH_TTL_SECONDS` samo ako se uvode kao podesive vrednosti;
- `apps/api/tests/systemContracts.test.ts`: public pristup, tačan response shape, `200` u degraded stanju, manifest sada ima tri dostupne health rute, TypeScript-only target.

Probe:

- email: `${MAIL_SERVICE_URL}/api/ready`;
- storage: `${STORAGE_SERVICE_URL}/api/ready`;
- PDF: `${PDF_SERVICE_URL}/api/health`;
- Excel: `${EXCEL_SERVICE_URL}/api/health`.

Ne koristiti shared service secret za ove javne health rute i ne prosleđivati URL-ove klijentu.

### Faza S3: OpenAPI i SDK

1. Pokrenuti iz `tapiz-lms` root-a `npm run generate:contracts`.
2. Ne menjati ručno `packages/sdk/typescript/src/generated/**`.
3. U `packages/sdk/typescript/src/resources/system/systemService.ts` dodati `getHealthStatus()` preko generated `SystemApi`.
4. U istom facade-u dodati `getHealthReady()` i prebaciti postojeći dashboard hook sa raw `@tapizlabs/sdk/client` poziva, jer frontend pravilo zahteva SDK subpath.
5. Izvesti javne tipove kroz `packages/sdk/typescript/src/resources/system/index.ts` ili `@tapizlabs/sdk/contracts`, prema generated obliku.

### Faza S4: status feature i stranica

Predložena frontend struktura:

- `apps/web/src/features/status/models/SystemStatus.ts`
- `apps/web/src/features/status/hooks/useSystemStatusQuery.ts`
- `apps/web/src/features/status/components/SystemStatusSummary.tsx`
- `apps/web/src/features/status/components/StatusComponentCard.tsx`
- `apps/web/src/features/status/index.ts`

Izmeniti:

- `apps/web/src/pages/public/StatusPage.tsx`: samo kompozicija, bez lokalnih modela kartice;
- `apps/web/src/shared/queryKeys.ts`: poseban `systemStatus()` ključ;
- `apps/web/src/features/landing/styles/effects.css`: četiri semantička tona, skeleton/stale stanje i responsive grid;
- `apps/web/src/i18n/locales/{en,sr,sr-Cyrl,fr,hu}/misc.json`: nazivi, opisi, impact tekst i statusi za sve komponente;
- `apps/web/src/features/dashboard/hooks/useHealthReadyQuery.ts`: SDK facade umesto raw client-a.

UX zahtevi:

- Posebno prikazati core (`Aplikacija`, `Baza`, opciono `Cache`) i integracije (`E-pošta`, `Storage`, `PDF`, `Excel`, `Kalendar`).
- Zameniti boolean `StatusPill` union statusom. `unknown` nikad ne renderovati kao crveni outage.
- Ukupni banner koristi server `overall`; ekran reader dobija jednu `aria-live="polite"` promenu po novom snapshot-u.
- `checkedAt` dolazi iz API-ja i formatira se prema aktivnom locale-u.
- Kada status poziv ne uspe, prikazati LMS kao nedostupan, a zavisnosti kao neproverene. Ne tvrditi da je svih pet servisa palo.
- Zadržati link ka centralnom `https://status.tapiz.site` incident/history proizvodu.
- Ne prikazivati sirove exception poruke ili interne hostove.

### Faza S5: degraded ponašanje na potrošačkim ekranima

1. Napraviti mali shared selector/hook nad status query cache-om, bez zasebnog poll-a po dugmetu.
2. Scoresheet `ExportDropdown.tsx` dobija odvojene `excelAvailable` i `pdfAvailable` vrednosti i razlog. Ne koristiti jedan zajednički `busy/disabled` kao signal dostupnosti oba servisa.
3. `unknown` ne blokira pokušaj exporta; `unavailable` blokira i prikazuje objašnjenje. Direktan request failure ostaje pokriven lokalizovanim toastom.
4. Server-side mail/storage adapter greške mapirati ciljano na 503 na rutama koje ne mogu da završe operaciju. Pre izmene svakog ugovora proveriti njegov trenutni `withErrors` spisak i UI potrošača; ne uvoditi globalni catch koji bi post-commit mail failure pretvorio u lažni neuspeh osnovne operacije.
5. Ovo je odvojena rollout faza od status stranice, kako javni monitoring ne bi zavisio od kompletne migracije svih potrošačkih tokova.

## 6. Scoresheet workspace ciljna kompozicija

```text
Normal page
┌ PageHeader: Tabele + opis                 SubjectSelector ┐
└────────────────────────────────────────────────────────────┘
┌ Scoresheet workspace shell ────────────────────────────────┐
│ [Sheets glyph] Naziv tabele · godina  Save state     [⛶]  │
│ Home | Data | Review | Export                               │
├ Aktivni ribbon alati, stabilna visina ──────────────────────┤
│ Student │ Indeks │ Kolona A │ Kolona B │ ...                │
│         virtualizovana mreža zauzima sav preostali prostor  │
│         horizontalni i vertikalni scroll ostaju u gridu     │
├──────────────────────────────────────────────────────────────┤
│ [+] Tabela 1 | Tabela 2 | ...      redovi/kolone · prečice  │
└──────────────────────────────────────────────────────────────┘
```

U fullscreen režimu PageHeader, sidebar i ostali app chrome nisu vidljivi; isti workspace zauzima viewport. State, query cache i otvoreni dokument se ne remount-uju pri ulasku/izlasku.

### Ribbon sadržaj

- `Home`: search, add column, show hidden columns, lock/unlock i jasno save stanje.
- `Data`: filter, bulk import, import students, copy columns, transfer.
- `Review`: statistics, version history i opt-in delete mode.
- `Export`: PDF i Excel, sa individualnim availability stanjem.

Akcija se pojavljuje na jednom mestu. Stari `Advanced` meni se može zadržati samo kao overflow na uskim širinama; ne sme paralelno da duplira sve ribbon akcije na desktopu.

## 7. Implementacija Scoresheet-a po fazama

### Faza W1: razdvajanje container-a i workspace prikaza

Predloženi novi fajlovi:

- `apps/web/src/features/scoresheet/components/workspace/ScoreSheetWorkspaceContainer.tsx`
- `apps/web/src/features/scoresheet/components/workspace/ScoreSheetWorkspace.tsx`
- `apps/web/src/features/scoresheet/components/workspace/ScoreSheetWorkspaceHeader.tsx`
- `apps/web/src/features/scoresheet/components/workspace/ScoreSheetRibbon.tsx`
- `apps/web/src/features/scoresheet/components/workspace/ScoreSheetTabs.tsx`
- `apps/web/src/features/scoresheet/components/workspace/scoresheetWorkspace.css`
- `apps/web/src/features/scoresheet/hooks/useScoreSheetWorkspaceFullscreen.ts`

Odgovornosti:

- `ScoreSheetsPage.tsx`: `PageHeader`, subject selection, loading/no-subject/no-sheet grananje;
- container: sheet/query/action/dialog orchestration;
- workspace: isključivo layout i prosleđivanje akcija;
- postojeći `SheetContent`, `SheetGrid` i cell komponente ostaju feature komponente i postepeno se prilagođavaju, bez promene API ugovora.

Prebaciti izbor prve tabele u effect. Sačuvati reset filtera i zatvaranje history panela pri promeni predmeta/tabele.

### Faza W2: stabilan viewport i spreadsheet grid

1. Workspace normalna visina: `clamp(40rem, calc(100svh - <izmereni page chrome>), 90rem)`. Konačnu konstantu potvrditi render testom na realnom `UILayout`-u, ne nagađati samo iz izolovane komponente.
2. `SheetGrid.tsx` postaje `flex min-h-0 flex-1`; ukloniti statički `maxHeight: 50vh`.
3. Isti `scrollRef` ostaje izvor za `useVirtualizer`; promena layouta ne sme da zameni scroll element između rendera.
4. Sticky header ostaje; `Student` i `Indeks` postaju frozen leve kolone na desktopu. Potrebno je eksplicitno uskladiti `left` offsete, z-index i background u header/body ćelijama.
5. Minimalna širina i širina dinamičkih kolona ostaju izvedene iz broja kolona. Horizontalni scroll pripada gridu, ne celoj stranici.
6. `SheetGridFooter` i sheet tab strip su fiksni na dnu workspace-a. Brojači i shortcut hintovi ne smeju nositi primarnu poruku fontom manjim od dozvoljenog.
7. `Student`, `Indeks`, fullscreen, ribbon i status čuvanja ključeve dodati u svih pet `scoresheet.json` fajlova i pokrenuti locale audit.

### Faza W3: save state i ribbon akcije

1. `useCellSaveQueue` treba da izloži `idle | saving | error`, ne samo boolean. Pending counter sprečava lažno „sačuvano“ između dve queued mutacije.
2. Greška zadržava postojeći toast + refetch server truth, ali workspace header ostaje u `error` stanju dok sledeće uspešno čuvanje ili refetch ne potvrdi stanje.
3. Ne dodavati undo/redo dugmad samo radi sličnosti sa Docs. Scoresheet nema pouzdan command history; ribbon prikazuje samo stvarne postojeće sposobnosti.
4. Lock i aktivni filter ostaju read-only izvori. Workspace jasno prikazuje oba razloga, a ne samo disabled ćelije.
5. `SheetActionBar`/`ExportDropdown` razložiti tako da ribbon koristi iste callback-e i jednu definiciju availability/disabled pravila.

### Faza W4: fullscreen radni režim

1. Fullscreen se pokreće samo iz korisničkog klika preko `document.documentElement.requestFullscreen()`.
2. Workspace root tokom aktivnog režima dobija `fixed inset-0 z-* h-screen min-h-0` i neprovidnu semantic surface pozadinu.
3. Fullscreen state se sinhronizuje isključivo preko `fullscreenchange`; `Escape`, browser UI i odbijen request ne smeju ostaviti lažno aktivnu ikonu.
4. Po izlasku vratiti prethodni fokus na fullscreen dugme i obnoviti body scroll stanje.
5. Pošto je `document.documentElement` fullscreen element, postojeći DS portali u `document.body` ostaju u fullscreen stablu. Ovo je razlog da se ne kopira doslovno `DocumentEditor` shell-level fullscreen obrazac.
6. Ako Fullscreen API nije podržan, ponuditi CSS focus mode koji zauzima viewport aplikacije, uz drugačiji lokalizovan opis. Ne predstavljati ga kao browser fullscreen.
7. Tastatura: `Escape` prepušten browseru; opciono `Ctrl/Cmd+Shift+F` za ulazak/izlazak, uz ignorisanje kada je fokus u inputu ili modalu.
8. Otvoreni `ActionMenu`, `SidePanel`, `BaseModal`, `ConfirmDialog`, `Select` i toast proveriti u fullscreen-u. Fokus trap, Escape i restore focus moraju ostati DS ponašanje.

### Faza W5: responsive i pristupačnost

- Scoresheet ne dobija Docs-ov desktop-only limit. Na manjim ekranima zadržava horizontalni grid i sažeti overflow meni.
- Fullscreen dugme se prikazuje samo kada postoji smislen viewport i podržan API/focus fallback.
- Sve icon-only akcije imaju preveden `title` i `aria-label`; status čuvanja koristi `aria-live="polite"` bez objave na svaki keystroke.
- Proveriti keyboard cell navigation, frozen kolone, 200+ redova, 20+ kolona, 200% zoom i reduced motion.
- Koristiti DS tokene i komponente; bez hardkodiranih boja i bez lokalnog prepisivanja geometrije `Button`, `ActionMenu`, `SidePanel` ili modala.

## 8. Testovi i provere

### API i SDK

- `npm run generate:contracts:check`
- `npm run typecheck -w apps/api`
- `npm run build -w apps/api`
- contract testovi za `healthStatus` i unit testovi agregatora sa kontrolisanim timeoutima;
- test da parcijalni pad vraća HTTP 200 + `overall: degraded`;
- test da se interni URL/exception nikada ne pojavljuje u payload-u;
- test da `/health/ready` zadržava postojeće DB-only fail pravilo;
- SDK `npm run typecheck`, `npm test`, generated diff review.

### Web

- unit test status mapiranja za sva četiri stanja, stale snapshot i potpuni query failure;
- component test da `checkedAt` koristi server vreme;
- Scoresheet testovi za normal/fullscreen toggle sa mock Fullscreen API-jem;
- test da grid scroll element ostaje virtualizer host i da se `50vh` limit ne vraća;
- test da PDF outage ne blokira Excel i obrnuto;
- `npm run lint -w apps/web`
- `npm run typecheck -w apps/web`
- `npm run audit:cycles -w apps/web`
- `npm run audit:locales -w apps/web`.

### Vizuelna verifikacija

- light/dark i svih osam skinova;
- `en`, `sr`, `sr-Cyrl`, `fr`, `hu`;
- širine približno 390, 768, 1280, 1440 i 1920 px;
- normal, loading, stale, degraded, unavailable i unknown status snapshot;
- normal i fullscreen Scoresheet, sa otvorenim ActionMenu, filter/statistics/history SidePanel-om i najmanje jednim modalom;
- bez horizontalnog scrolla cele authenticated stranice; scroll ostaje unutar workspace/grid-a.

## 9. Redosled isporuke

1. Mail `/api/ready` + deploy.
2. LMS API health status ugovor, agregator i testovi.
3. OpenAPI/SDK regeneracija i system facade.
4. Javna status stranica i svih pet locale-a.
5. Scoresheet container/layout refaktor bez fullscreen-a, uz regresione provere.
6. Ribbon, save state i spreadsheet tab/status bar.
7. Fullscreen/focus mode i portal/accessibility provere.
8. Consumer degraded-mode gating za PDF/Excel, zatim ciljano mail/storage 503 mapiranje.
9. Ažuriranje changelog/version tek kada funkcionalnost stvarno ide u release.

## 10. Rizici i zaštite

- **Lažno zelen mail status:** postojeći `/api/health` ne proverava SMTP. Zato je mail readiness preduslov, ne opcioni polish.
- **Status fan-out trošak:** centralni TTL + single-flight i postojeći storage provider cache sprečavaju probe po svakom posetiocu.
- **Portal nestaje u fullscreen-u:** fullscreen target mora biti `document.documentElement`, a vizuelno samo workspace postaje fixed.
- **Status endpoint utiče na deployment:** novi endpoint se ne koristi za Vercel readiness i parcijalni kvar vraća 200.
- **Direktni browser exporti:** centralni status je signal za UX, ali nije garancija sledećeg requesta. Svaki PDF/Excel poziv i dalje mora imati sopstveni error handling.
- **Stale mape:** `tapiz-lms` i `tapiz-services` MAP provera je trenutno stale. Posle dodavanja `features/status` i novih foldera pregledati i ažurirati odgovarajuće `MAP.md` auto sekcije propisanim `claude-mapper` tokom implementacije; ne ručno menjati `AUTO` blokove.
- **Širenje scope-a:** status stranica ne uključuje mailbox, Boards ili centralni Cloud Status backend. Oni ostaju zasebni proizvodi/komponente dok se eksplicitno ne dodaju.

## 11. Definition of done

- `/status` jasno prikazuje core, e-poštu, storage, PDF, Excel i lokalni kalendar u četiri stanja.
- API status payload je ugovoren, SDK-generisan, ne otkriva internu konfiguraciju i ne menja `/health/ready` ponašanje.
- Parcijalni pad servisa daje `overall: degraded`, a ne lažni potpuni outage.
- Scoresheet u normalnom režimu koristi raspoloživu visinu, ima spreadsheet chrome i više nema `50vh` radni prozor.
- Fullscreen prikazuje samo workspace, zadržava sve menije/panele/modale, izlazi na Escape i ne gubi nesnimljene izmene.
- PDF/Excel kvar ne blokira unos i čuvanje ocena.
- Svi novi tekstovi postoje u pet locale-a, svi navedeni checkovi prolaze i vizuelna matrica je proverena.
