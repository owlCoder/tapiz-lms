# Changelog

All notable changes to the Tapiz LMS Student app are documented here.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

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

[Unreleased]: https://github.com/owlCoder/tapiz-lms-student-android/compare/v1.1.0...HEAD
[1.1.0]: https://github.com/owlCoder/tapiz-lms-student-android/compare/v1.0.0...v1.1.0
[1.0.0]: https://github.com/owlCoder/tapiz-lms-student-android/releases/tag/v1.0.0
