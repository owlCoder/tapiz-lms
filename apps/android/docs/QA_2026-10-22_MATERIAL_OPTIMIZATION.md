# LMS Android — optimizacija materijala i isporuke

Izdanje: 1.221026.8-a / versionCode 52, 2026-10-22, main.

## Promene

MaterialsViewModel sada razdvaja uspešnu mutaciju od jednog usklađivanja detalja.
Izmena naziva/opisa u istoj fascikli, upload i uklanjanje priloga ažuriraju redove
u već učitanim stranicama bez ponovnog GET-a liste. Kreiranje, brisanje i promena
fascikle i dalje čitaju prvu stranicu: API sortira po folder, sortOrder i createdAt.
Nijedan klijentski raspored ne zamenjuje taj serverski redosled.

| Radnja | Pre: mutacija + čitanja | Sada |
| --- | --- | --- |
| Izmena u istoj fascikli | 3 zahteva | 2 zahteva |
| Upload / uklanjanje priloga | 3 zahteva | 2 zahteva |
| Kreiranje / promena fascikle | 3 zahteva | 3 zahteva |
| Brisanje materijala | 2 zahteva | 2 zahteva |

Brojevi opisuju uredan tok bez obnavljanja autentifikacije; novi request-budget
unit testovi proveravaju tačan broj poziva i da se otvara stvarni ID rezultata.
Nije rađeno merenje latencije na produkciji.

Ponovljeni bind istog predmeta ne učitava listu ponovo pri rekreaciji aktivnosti.
Aktivna čitanja i preuzimanja se dele, uz neposrednu zaštitu od dvostrukih mutacija.
Promena predmeta, zatvaranje detalja i početak mutacije otkazuju zastarele poslove.
Uspešna mutacija sa neuspešnim čitanjem ne prikazuje se kao neuspešan upis:
retry ponavlja samo detalj. Neuspešan početni detalj ostaje otvoren sa retry akcijom.

Grupisani, paginirani i detaljni materijali koriste zajedničko direktno mapiranje
DTO-a u MaterialModels, bez JSON encode/decode prolaza. Postojeća invalidacija
studentskog/offline keša i čišćenje sesije ostaju aktivni; signed URL nema keš.
Prilozi su lazy stavke, a brisanje koristi zajedničku destruktivnu potvrdu.

## Lokalno testiranje

API je http://127.0.0.1:3101/api/, MySQL Docker 127.0.0.1:13306; samo DEMO-*
predmeti i @demo.tapiz.local nalozi. Produkcija nije korišćena za funkcionalne
provere. UI testovi čuvaju ID sopstvenog kreiranog materijala i brišu ga po tom
ID-u. PDF fixture stvara/briše samo sopstvene materijale i nedelju.

Jedanaest novih unit testova proverava broj poziva, pagination, bind/refresh/open
coalescing, stvarni ID novog materijala, promenu fascikle, backfill posle brisanja,
dvostruki klik, retry posle upisa, otkazivanje stare stranice pri mutaciji i promenu
predmeta usred mutacije. Viewer handoff se proverava samo za aktuelni prilog.

Dva asistentska UI toka prolaze kreiranje, izmenu, rekreaciju, proveru ažuriranog
reda, premeštanje fascikle i otkazivanje/potvrdu brisanja (SR/light i EN/dark).
Novi studentski tok otvara sve priloge, proverava odsustvo upravljačkih kontrola i
čuva otvoren detalj pri rekreaciji. Završni ACTION_VIEW za oba PDF-a presreće se
posle stvarnog lokalnog API poziva; API test zasebno preuzima bajtove oba fajla.

## Organizacija Desktopa

Stari LMS/Admin AAB paketi i QA folderi premešteni su pod:
`/Users/danijel/Desktop/tapiz/_local/artifacts/android-releases/{lms,admin}/<version>/`.
Manifest `desktop-cleanup-2026-10-22.json` čuva originalne/nove putanje i checksum
arhiviranih AAB-ova. Lični dokumenti, video fajlovi i projekti nisu premeštani.

Novi QA izveštaji idu direktno pod:
`/Users/danijel/Desktop/tapiz/_local/artifacts/android-releases/lms/1.221026.8-a/qa/`.
Na samom Desktopu ostaje samo najnoviji LMS release AAB.

## Rezultati

- 107/107 unit testova, bez preskočenih; Kotlin kompilacija bez upozorenja.
- 53/53 lokalnih API/UI provera: 26 API + 27 UI.
- 12/12 dodatnih provera na 150% fonta: 10 UI + 2 API. Pregledani su SR/light i
  EN/dark snimci. Font vraćen na 1.0.
- Izveštaji, logovi i snimci ostaju u lokalnoj arhivi iznad, izvan Desktop korena.

- Release lint: 0 grešaka, 37 upozorenja i 7 hintova; isti nalazi kao prethodno izdanje.
- `:app:testDebugUnitTest :app:lintRelease :app:bundleRelease`: BUILD SUCCESSFUL.
- AAB je potpisan; sertifikat odgovara prethodnom LMS izdanju. Release koristi
  produkcioni API i web, LOCAL_TEST_MODE=false. Nema DEMO lozinke ili debug/QA
  entrypoint-a u Dex-u.
- AAB: `/Users/danijel/Desktop/tapiz-lms-1.221026.8-a.aab`.
- SHA256: `52c758f8c81194a595fc9815946f3938d57d054966f7252302f153d90f146fbe`.
- Arhivirano je ukupno 18 starih release/QA stavki. Na Desktop korenu je
  ostao samo novi LMS AAB među ovim release artefaktima.

Posle objave na Play-u ukloniti `api.tapiz.site` sa Vercel projekta `tapiz-rest-api`.
