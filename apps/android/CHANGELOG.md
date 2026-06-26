# Changelog

All notable changes to the Tapiz LMS Student app are documented here.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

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
  tapiz.site skeniranjem) — ranije nedostupno iz UI-a.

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
- **QR prijava na vebu** — ulogovan student skenira QR sa `tapiz.site` prijave i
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
