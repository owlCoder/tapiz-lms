# Changelog

All notable changes to the Tapiz LMS Student app are documented here.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
with product versions in the workspace `M.DDMMYY[.N]-a` scheme.

## [Unreleased]

## [1.221026.9-a] — 2026-10-22

### Changed
- Shared text fields now use a neutral ink/white focus outline, cursor and selection handles in both themes, including login and PIN forms.
- Redesigned Settings into grouped appearance/language, account, home, security and about surfaces with quieter rows and dividers. Search filters individual account actions.
- Display/readability and home customization open compact shared sheets; selection/search/panel state survives activity recreation. Bottom navigation hides while these panels are open and returns on dismissal for both roles.
- Preserve theme/language, density, contrast, profile/security, device sessions, notification preferences, web-login QR, PIN/biometrics, assistant license and about actions.
- Release 1.221026.9-a, versionCode 53; newest signed LMS AAB on Desktop, QA and previous bundles in the local archive.

## [1.221026.8-a] — 2026-10-22

### Changed
- Material edits, uploads and attachment removals reconcile one detail and patch already loaded pages. Create/delete and folder moves still refresh list membership/order from the API.
- Coalesce duplicate reads/downloads, retain pages on activity recreation, block consecutive mutations immediately and cancel obsolete work when changing subjects or closing details.
- Map paginated/grouped/detail material DTOs directly with one shared projection, avoiding JSON round trips.
- Render material attachments lazily, retain failed detail sheets with a read-only retry and use the shared destructive confirmation for deletion.
- Release 1.221026.8-a, versionCode 52; only the latest signed LMS AAB is delivered to Desktop. Historical packages and QA outputs live under the local Android release archive.

## [1.221026.7-a] — 2026-10-22

### Added
- Open linked materials directly from each syllabus week, with native descriptions and all attachment actions, including materials without files. Serbian/English, light/dark and restored detail selection.

### Changed
- Resolve links using one subject-wide materials read, shared with the existing materials cache; skip the read when no week has links. Missing and unpublished links are omitted like the web.
- Preserve material folder/publication fields, index linked materials once, map syllabus DTOs directly, coalesce refresh/download taps and cancel work when changing subjects or closing a detail. Failed materials reads can retry without reloading weeks.
- Keep plan-gated materials locked while syllabus topics remain readable. Fetch signed attachment URLs only on tap.
- Release 1.221026.7-a, versionCode 51; delivery on main.

## [1.221026.6-a] — 2026-10-22

### Added
- Native Sign-ins and devices for students and assistants: active devices, last activity/expiry, current-device badge, individual/bulk sign-out with confirmation, and sign-in history.
- Search by device/network/method, independent loading/error/empty states, state retained across activity recreation, Serbian/English screens and shared settings navigation.

### Changed
- Load each security tab only when opened; coalesce refreshes, refresh the selected tab on resume and reconcile devices once after revoking another session. Activity is never cached on disk.
- Map generated activity DTOs directly to display models. Register the generated UUID serializer and expose four existing auth operations to the Kotlin SDK.
- Identify LMS Android requests and refreshes with a coarse app header, so sign-ins are recognized as the Android app rather than a web browser.
- Revoking this device uses the existing local logout cleanup, including the cached profile, and returns to login without an extra request under the revoked identity.
- Release 1.221026.6-a, versionCode 50; delivery on main.

## [1.221026.5-a] — 2026-10-22

### Added
- Native assistant teams: create, rename, delete, inspect members, add up to 200 enrolled/unassigned students in one bulk operation, and remove members with confirmation.
- Search members by name/index, retain name/search/selection drafts across activity recreation, Serbian/English screens and a pinnable Teams tool plus subject-detail shortcut.

### Changed
- Apply API mutation responses directly instead of refetching the team list. Load the enrollment roster only when the member picker opens; share list reads in a 30-second, logout-cleared cache.
- Preserve web-linked score columns during rename, explain partial bulk results and preserve subject enrollment when removing teams/members.
- Expose six existing team operations to the generated Kotlin SDK; team randomization and grading tables remain on the web.
- Release 1.221026.5-a, versionCode 49; delivery on main.

## [1.221026.4-a] — 2026-10-22

### Added
- Native quiz history for open and closed quizzes, with the best server-calculated result, submission dates in the device timezone and expandable released feedback.
- Clear empty/unreleased states, live refresh, Serbian/English copy and state retained across activity recreation. Viewing history never starts a new attempt.

### Changed
- Load history only for the selected quiz; expand answers from the same response without per-attempt requests or persistent feedback caches.
- Invalidate only the matching in-flight cache entry. Other subjects keep sharing their requests, while old loads cannot overwrite newer data or repopulate a cleared session.
- Improve quiz cards with wrapping titles and separate Start/My attempts actions; retain fractional and large point values in the final result.
- Release 1.221026.4-a, versionCode 48; delivery on main.

## [1.221026.3-a] — 2026-10-22

### Added
- Native sharing of personal flashcard sets: create and copy a public web link, inspect its expiry, renew an expired link and confirm revocation. Published assistant sets remain read-only.
- Serbian/English sharing screens in both themes, with selectable wrapping URLs, independent loading/errors and state retained across activity recreation.

### Changed
- Cache flashcard lists for 60 seconds and card contents for 30 seconds; concurrent readers share requests. Logout and explicit refresh clear all flashcard caches.
- Refresh only affected cards/counts after edits; renaming no longer reloads cards, and creating a set no longer starts the same card request twice.
- Expose the existing three sharing operations to the generated Kotlin SDK; preserve the raw-body workaround for a top-level JSON null.
- Release 1.221026.3-a, versionCode 47; delivery on main.

## [1.221026.2-a] — 2026-10-22

### Changed
- Share neutral subject filters, theme and language controls, with selected-state semantics, wrapping labels and equal option heights.
- Let bottom navigation grow for larger labels; label profile/menu actions and remove duplicate click targets from cards and icon buttons.
- Keep score details readable with long names, explicit expanded/collapsed state and a header-only collapse action.
- Match the web score overview: summarize capped numeric inputs only when the teacher has no formula, retain server-computed cells and use the same effective pass thresholds.
- Restrict the existing pull-request CI gate to main; preview/dev delivery is retired.

### Fixed
- Avoid counting formula results again in an Android-only total.
- Preserve explicit zero thresholds, decimal points and large point values; show an explicit message before scores are entered.

## [1.221026.1-a] — 2026-10-22

### Changed
- Tighten the dashboard greeting and subject grid; share readable navigation cards and metadata rows.
- Give study actions priority in flashcards, explicit card/set action labels, correct previous/next arrows and a set action menu.
- Show exam registration status, dates, seats and deadlines clearly; distinguish unregister and delete actions with a soft danger tone.
- Keep notification Save visible while scrolling, show unsaved changes and make complete switch rows tappable.
- Let buttons and subject pickers accommodate long labels and larger system fonts; expose disabled buttons correctly to accessibility services.

### Fixed
- Prevent overlapping titles, metadata and actions in calendar, materials, syllabus, study overview and practical submission cards.
- Keep notification category drafts unsaved when only changing notification snooze.
- Reset a saved flashcard to its question consistently, including when the local API responds within one UI frame.

## [1.221026-a] — 2026-10-22

### Added
- Native student exam registration with conflict confirmation, personal and published flashcards, syllabus, team, academic calendar and study overview.
- Full post detail and polls; assistant post creation, editing, publication, pinning and deletion.
- Native practical file submissions and feedback; assistant submission review and grading.
- Paginated materials for both roles, with assistant material editing and file uploads/deletion.
- Notification categories/channels, snooze and typed native destinations.
- Isolated local test builds (`.local` package), loopback-only networking and instrumented demo journeys.

### Changed
- Keep native editor drafts and selected subjects through activity recreation; retain readable long text, links and special characters.
- Offer explicit web handoffs for large editors and transcript PDF export.
- Bound file uploads to the assignment limit and the production API request ceiling (up to 4 MB).
- Match the current LMS web light palette and subject-first home; share sheet geometry and readable headings.
- Use each subject's attendance policy for warnings, retaining unique (type, number) term counts.
- Extend the generated Kotlin client through RouteContract targets for the new native workflows.

### Fixed
- Decode absent form responses and teams as null instead of a serialization error.
- Send explicit required JSON null when clearing notification snooze.
- Invalidate score caches after each successful cell in a partially failed update.
- Normalize MySQL agenda date expressions before ISO serialization.

Large quiz/document/slide editors and the full scoresheet grid remain on the web.

## [1.211026-a] — 2026-10-21

### Changed
- Use the production API for debug and release builds, preserving local API overrides.
- Move web links, privacy policy and web-login QR approval to the new production web domain.
- Put My scores in the second student navigation slot; keep Subjects in Home tools and My week in All tools.
- Regenerate the shared Kotlin SDK after the API cutover and remove retired resource-booking endpoints.

### Fixed
- Count attendance by term (type and number), merging assistant/day realizations in summaries and subject details.
- Accept web-login QR codes only from the exact production HTTPS host; cover host validation and attendance terms with unit tests.

## [1.181026.2-a] — 2026-10-18

### Added
- Student My week: unified API agenda with local dates, statuses, native subject tabs and explicit web destinations for exams/practical work.
- Shared searchable All tools catalog and up to three role-specific pinned home shortcuts.
- Device preferences for compact spacing, high contrast and resettable home section visibility.

### Changed
- Simplify assistant home, remove duplicate navigation/QR shortcuts and the redundant institution clock, and make detailed report tables optional.
- Share one settings screen across roles, including profile/security access and useful empty search feedback.
- Show readable, scrollable subject tab names and keep the selected agenda target visible.
- Give sheets a close button, bounded viewport and topmost Back/keyboard handling; use standalone empty states.

### Fixed
- Encode student subject titles containing slashes in navigation.
- Preserve required datetime seconds in Retrofit query parameters and JSON bodies.
- Decode API numeric profile groups and scoresheet decimals instead of requiring quoted strings.
- Load subject detail tabs concurrently with a four-request bound while keeping repository caches.
- Refresh assistant metrics/activity with subjects and stop the expiry tick in the background.
- Keep the tools overlay outside lazy-list measurement and preserve bottom navigation after dismissal.
- Match Serbian search without accents and remove the last blue startup background.

## [1.181026.1-a] — 2026-10-18

### Changed
- Use neutral black/white chrome throughout, keeping blue for focus and small details.
- Slow navigation and sheets with balanced easing; replace per-frame full-screen blur with a stable scrim.

### Added
- Assistant attendance scanner from the central navigation action, with inline subject/session selection and session creation.
- Complete live session roster, including QR scans accepted before the regular batched DB flush.

### Fixed
- Keep web-login scanning separate from student attendance scanning and assistant student-code scanning.
- Cancel stale scanner callbacks when a sheet closes or the selected session changes.

## [1.181026-a] — 2026-10-18

### Changed
- Align student and assistant UI with the LMS web: one light/dark palette, Inter and serif headings, neutral controls, editorial cards, searchable settings and raised QR navigation.
- Put email and password in the same login form and preserve full recovery codes.

### Fixed
- Keep the QR scan button visible above the navigation bar.
- Bind two-factor verification to the password challenge issued to this device.
- Release builds use the production API, with signing, shrinking and endpoint checks enabled.

## [1.200726-a] — 2026-07-20

### Changed
- New brand glyph: the "L" mark (Learning) replaces the previous horizontal-bar-crossed-by-a-full-height-vertical-stem mark, which read as a religious cross. Updated launcher icon, monochrome themed icon, and splash screen.

## [3.0.12] — 2026-07-02

### Fixed
- Top-bar scrim (TopBarScrim, koristi ga AppTopBar i StickyPageHeader) je fade-ovao
  ka providnom *unutar* svoje deklarisane visine — na uređajima gde
  Modifier.blur/haze ne renderuje (RenderEffect nepodržan), deo zaglavlja je
  ostajao delimično proziran i tekst liste koji se skroluje ispod naslova se
  probijao kroz njega (vidljivo na asistentskom dashboard-u, prvi red ispod
  "Predmetni"). Scrim sada ostaje potpuno neproziran preko cele prosleđene
  visine i dodaje sopstveni fade-tail (32dp) POSLE nje, umesto da izjeda iz nje.

### Changed
- "Skeniraj QR kod za prijavu" (Podešavanja) i potvrda prijave na Scan ekranu
  više ne pominju domen — tekst je sada "Prijavi se na drugi
  uređaj" (ne otkrivamo interne URL-ove korisniku).

## [3.0.10] — 2026-07-02

### Added
- Predictive back gesture (Android 14+): enableOnBackInvokedCallback=true.
- Per-app jezik u sistemskim podešavanjima (Settings → App languages) preko
  android:localeConfig / locales_config.xml (SR/EN).

### Changed
- Release build: isShrinkResources=true (manji APK uz postojeći minify).
- Compose BOM 2024.10.01 → 2025.06.01 (+ activity-compose, navigation-compose
  bump) u sve tri Tapiz Android aplikacije.
- Tema/jezik picker u Podešavanjima: manji vertikalni padding oko kartice —
  manje praznine oko tabova.
- PageHeader je sada uvek jednolinijski (ellipsize) — sprečava da drugi red
  dugog naslova upadne u providnu zonu scrim-a i preklopi se sa sadržajem.

## [3.0.9] — 2026-07-01

### Changed
- Splash ekran sada prati sistemsku svetlu/tamnu temu (isti recept u sve tri
  Tapiz Android aplikacije): svetla tema = svetli canvas #E8F4F8 + glif u
  #0891B2; tamna tema = navy #0A0E14 + cyan #22D3EE (preko
  @color/splash_background / @color/splash_glyph sa values-night varijantama).
- Svetla pozadina prozora usklađena sa LightColors.canvasTop (#E8F4F8,
  ranije #F3F5F1) — bez blica pogrešne nijanse pri pokretanju.

## [3.0.8] — 2026-07-01

### Changed
- Vizuelno usklađivanje sa Tapiz Boards (referentni stil svih Tapiz Android
  aplikacija): tamna tema više nije potpuno crna — koristi meku „navy" podlogu
  (`#0A0E14 → #0D1117`) sa cyan radijalnim sjajem vidljivim i u tamnoj temi
  (geometrija sjaja preuzeta iz Boards `GradientBackground`).
- `values-night` pozadina prozora promenjena sa `#000000` na `#0A0E14` (bez
  crnog blica pri pokretanju u tamnoj temi).
- Dugme „Nazad" u zaglavljima je sada obična strelica bez kružne pločice
  (novi deljeni `BackArrowButton`, kao u Boards top baru) — važi za sve ekrane,
  sheet overlaye i obaveštenja.
- „O aplikaciji": logo se crta kao cyan glif (bez pločice, kao Boards);
  „Okruženje" i „API" se izvode iz stvarnog `BuildConfig.API_BASE_URL` (dev
  build više ne tvrdi da je Production).
- Header stranica (`PageHeader`/`StickyPageHeader`) je Boards-style: kompaktan
  52dp bar sa naslovom 22sp SemiBold, bez podnaslova; isti scale važi i za
  `AppTopBar` naslov na detalj ekranima.
- In-app „Šta je novo" changelog uklonjen iz „O aplikaciji" (LMS i Boards) —
  changelog živi na Play Store listingu i u `CHANGELOG.md`.
- Headeri su potpuno transparentni preko kanvasa (Boards struktura): `TopBarScrim`
  boji kanvas umesto svetlije frost trake; „O aplikaciji" je direktan port
  Boards `Scaffold`+`TopAppBar` rasporeda.
- Površine preslikane na Boards tokene: `GlassCard` = `card` boja + 16dp radius
  (umesto sive `surfaceSolid` + 20dp); paneli/overlayi/toast = `card`;
  chipovi/inputi/kontrole = `cardSubtle`; `surfaceSolid` se više ne koristi u UI.

### Added
- Onboarding sada počinje izborom jezika (SR/EN) pa uslovima korišćenja —
  dalje se ide tek posle „Prihvatam" (tekst uslova preuzet iz web landing i18n,
  `ui/onboarding/TermsContent.kt`, generiše ga `apps/web/gen-terms.cjs`).
  Isti tok dodat i u Boards i Cloud Status Android aplikacije.
- Tema/jezik pickeri: ikonica i tekst u istom redu, sa animiranim klizanjem
  akcentnog pill-a između opcija (`SegmentedPickerCard`) — primenjeno u sve tri
  Android aplikacije.
- „O aplikaciji" ujednačen u sve tri aplikacije: Verzija / Okruženje /
  Platforma / Autor (API host se više ne prikazuje nigde).

## [3.0.1] — 2026-06-26

### Added
- Asistenti sada mogu da kreiraju, izmene i obrišu forme direktno iz aplikacije
  (do sada samo pregled). Builder ima naziv, opis, predmet, period otvaranja,
  i dinamička pitanja (kratak/dugačak odgovor, broj, padajući izbor sa opcijama).
- Forme imaju tabove „Aktivne“ / „Zatvorene“ za jasniji pregled.

### Changed
- Ceo forms domen (lista, detalj, statistika, izmene) ide kroz generisani SDK
  klijent; samo sirovi odgovori po studentu ostaju na ručnom klijentu (dinamičan
  oblik odgovora). Opcije pitanja su sada uvek lista stringova.
- „Aktivne sesije“ na početnom ekranu razlikuju sesije po tipu (Predavanja,
  Auditorne/Laboratorijske vežbe, Konsultacije…) — predmet sa više paralelnih
  sesija prikazuje svaku posebno.
- QR overlay (i na početnom ekranu i na stranici predmeta) sada u zaglavlju
  prikazuje naziv predmeta + akademsku godinu, a tip i redni broj sesije kao
  podnaslov. „Nazad“ iz QR-a otvorenog iz liste vraća na listu aktivnih sesija.
- Doteran splash logo (centriran sa više prostora).

### Fixed
- Broj aktivnih sesija na početnom ekranu se osvežava odmah po kreiranju QR-a.
- Istekao QR se automatski uklanja iz liste aktivnih sesija (početni ekran i
  stranica prisustva) bez ručnog osvežavanja.
- Dugi nazivi predmeta se više ne seku — prelamaju se u dva reda.
- Builder formi je sada skrolabilan i ograničene visine (dugme „Sačuvaj“ uvek
  dostupno i sa više pitanja).

## [2.6.2] — 2026-06-26

### Fixed
- Prijava studenta i učitavanje poena/ocena ponovo radi — backend je vraćao 500
  pri prijavi zbog neserijalizovanog datuma u odgovoru.

## [2.6.1] — 2026-06-25

### Fixed
- Otklonjena greška 404 na nekim listing rutama izazvana zaostalom kosom
  crtom u putanji.

## [2.6.0] — 2026-06-25

### Changed
- Predmeti, prijava, institucije, dokumenti, prisustvo, forme i poeni sada
  koriste generisani SDK klijent (interna migracija, bez vidljivih promena u
  ponašanju).

## [2.5.4] — 2026-06-23

### Added
- Odgovori na forme dostupni su direktno iz detalja forme.
- Akcije za dokumente, objave predmeta i unapređen tok rešavanja kviza.

### Changed
- Fiksni headeri tab stranica sada koriste pravi blur sadržaja pri skrolovanju.
- Ujednačeni su visina headera i razmak između headera i sadržaja.
- Doterani su prikaz tajmera, potvrda izlaska i nastavak započetog kviza.

## [1.2.0] — 2026-06-21

### Added
- **Grafici prisustva** — animirani donut (prisutan vs izostao) i složene
  (stacked) trake po predmetu. Donut je hero na „Prisustvo" stranici i u
  detaljima predmeta; trake porede predmete; sve crta animirano.
- **Detalj predmeta — vremenska osa** (timeline) grupisana po mesecu sa sticky
  zaglavljima, čvorovima (zelen=prisutan, coral=izostao) i konektorom — mnogo
  manje skrolovanja za dugačku istoriju (npr. 75 zapisa).
- **Detalj predmeta — ikonice na tabovima** (Termini/Materijali/Kvizovi/
  Konsultacije) sa animiranim prelazom (horizontalni slide + fade), vizuelno
  odvojeni od filtera.
- **Multi-select filteri termina** — status (Prisutan/Izostao) i tipovi sesija u
  jednom redu; može se birati više odjednom + „Poništi".
- **Postavke → Nalog** sekcija sa **„Skeniraj QR kod za prijavu"** (prijava na
  veb skeniranjem) — ranije nedostupno iz UI-a.

### Changed
- **QR skener je sada overlay** (preko trenutnog taba) umesto zasebnog ekrana;
  rešeno preklapanje back dugmeta i naslova.
- **Promena lozinke je sada bottom-sheet overlay** umesto cele rute.
- **Tanji, konzistentni stil dugmadi** kroz celu aplikaciju (jedinstvena visina,
  radius i blaža senka) — npr. 2FA „Otkaži/Potvrdi" više nisu predebeli.
- **Bolji kontrast** statusnih oznaka (Prisutan/Izostao): meka tonirana ispuna +
  obojen tekst umesto belog na zasićenoj boji.
- Home „prisustvo" prsten zamenjen donutom (prisutan vs izostao).
- Predmeti — bogatije kartice (kod · godina · smer, strelica).

## [1.1.0] — 2026-06-21

### Added
- **QR prijava na vebu** — ulogovan student skenira QR sa veb prijave i
  odobrava veb sesiju (potvrda kao kartica u skeneru). Koristi postojeći
  `POST /auth/qr/confirm`; bez izmena na backendu.
- **Dashboard — Najnovija aktivnost**: poslednja evidentirana sesija sa relativnim
  danom („danas" / „pre 3 dana") i prečicom na predmet.
- **Dashboard — Prisustvo po predmetu**: trake po predmetu sa upozorenjem (coral)
  kad prisustvo padne u rizičnu zonu, uz „N u riziku" oznaku.
- **Dashboard — Moji poeni**: kompaktni pregled sa prečicom na poene.
- **Dashboard — pozdrav po dobu dana** + datum.
- **Detalj predmeta — tabovi** (Termini / Materijali / Kvizovi / Konsultacije) sa
  rezimeom prisustva fiksiranim na vrhu.
- **Termini — pretraga + sticky filteri + grupisanje po danu** (pregledno i sa
  mnogo zapisa).
- **App toast u stilu aplikacije** (Info/Uspeh/Greška) umesto sistemskog toasta.
- **Offline traka** kad nema internet veze.
- **Haptički odziv** na uspeh skeniranja/prijave i na toast poruke.

### Changed
- **Promena teme više ne vraća na početni ekran** i prelazi glatko (cross-fade
  semantičkih tokena).
- **Profil** redizajniran (avatar sa prstenom, „Izmeni" pill, polja sa labelama,
  zaključan email kao read-only).
- 2FA kod ograničen na 6 cifara (nema više sirove „Too big" greške).
- `ErrorBanner` vertikalno centriran (ikona + tekst).

### Removed
- Neiskorišćena DTO polja (čišćenje mrtvog koda).

## [1.0.0] — 2026-06-20

### Added
- Prva verzija: prijava/registracija (multi-step), SSO za studente, 2FA/TOTP.
- Predmeti, termini, prisustvo (QR check-in), materijali (preuzimanje), kvizovi,
  konsultacije, poeni, novosti, obaveštenja, profil i podešavanja.
- Soft / iOS dizajn jezik, svetla i tamna (pitch-black) tema.

[Unreleased]: https://github.com/owlCoder/tapiz-lms-student-android/compare/v2.6.2...HEAD
[2.6.2]: https://github.com/owlCoder/tapiz-lms-student-android/compare/v2.6.1...v2.6.2
[2.6.1]: https://github.com/owlCoder/tapiz-lms-student-android/compare/v2.6.0...v2.6.1
[2.6.0]: https://github.com/owlCoder/tapiz-lms-student-android/compare/v2.5.4...v2.6.0
[2.5.4]: https://github.com/owlCoder/tapiz-lms-student-android/compare/v1.2.0...v2.5.4
[1.2.0]: https://github.com/owlCoder/tapiz-lms-student-android/compare/v1.1.0...v1.2.0
[1.1.0]: https://github.com/owlCoder/tapiz-lms-student-android/compare/v1.0.0...v1.1.0
[1.0.0]: https://github.com/owlCoder/tapiz-lms-student-android/releases/tag/v1.0.0
