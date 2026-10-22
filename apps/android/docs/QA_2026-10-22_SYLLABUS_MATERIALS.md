# LMS Android — povezani materijali u planu rada

Izdanje: 1.221026.7-a / versionCode 51, 2026-10-22. Samo LMS Android, main.

## Promena i optimizacije

- Studentski Plan rada sada otvara native pregled povezanih materijala: opis,
  fascikla, svi prilozi i tekstualni materijali bez priloga. Postojeći ulazi sa
  početne strane i predmeta ostaju isti. SR/EN i zajednički light/dark stil.
- Jedan grupisani poziv po predmetu koristi postojeći StudentRepository keš;
  nema poziva za svaki materijal ili nedelju. Nema poziva za materijale ako plan
  nema linkove. Veze se indeksiraju jednom i rešavaju samo prema filtriranoj
  studentskoj listi; neobjavljene i obrisane stavke se preskaču kao na webu.
- Syllabus DTO se mapira direktno, bez JSON encode/decode prolaza. Fascikla i
  isPublished sada se prenose i u postojeći tolerantni model materijala.
- Aktivna osvežavanja i preuzimanja se ne dupliraju. Promena predmeta i zatvaranje
  detalja otkazuju zastareli rad. SavedStateHandle čuva izabran predmet/materijal.
- Neuspeh materijala ne skriva teme. Retry ponavlja samo materijale; 403 briše
  njihove podatke i prikazuje zajednički zaključani panel. Potpisani URL traži se
  tek na klik, bez keširanja URL-a.

## Izolacija i pokrivenost

Sve funkcionalne provere koriste http://127.0.0.1:3101/api/, lokalni Docker
MySQL 127.0.0.1:13306 i lokalno skladište. Nalozi su @demo.tapiz.local, predmeti
DEMO-*. LocalSyllabusFixture stvara sopstvene materijale, dva PDF priloga i jednu
slobodnu nedelju; briše isključivo sopstvene ID-eve i kada provera padne.
Produkcija nije korišćena za funkcionalne provere.

Šest novih VM testova pokriva lazy čitanje, prazne predmete, indeksiranje i
nepoznate veze, parcijalni neuspeh/retry/zaključavanje, otkazivanje zastarelog
predmeta, zajedničko aktivno osvežavanje, obnovu izabranog materijala, uklanjanje
nestalog linka, scope priloga, dvostruki klik i otkazivanje zastarele greške.

Novi lokalni API test potvrđuje filtriranje neobjavljenih/obrisanih linkova,
prenos fascikle i preuzimanje oba PDF tela. Dva UI testa koriste stvarnu navigaciju,
SR/light i EN/dark, sve priloge, tekst bez fajlova, rekreaciju i osvežavanje.
ActivityMonitor presreće samo završni ACTION_VIEW posle stvarnog poziva za URL;
proverava da odredište ostaje lokalno. API test zasebno preuzima PDF bajtove.

Postojeće API ponašanje izvan novog toka: direktni GET materijala proverava upis
na predmet i može vratiti opis neobjavljenog materijala. Novi ekran ne koristi
ovaj endpoint za rešavanje linkova; ne tvrdi se da API blokira direktan draft-ID.

## Rezultati

- 96/96 unit testova, bez preskočenih; Kotlin kompilacija bez upozorenja.
- 51/51 lokalnih API/UI provera: 26 API + 25 UI, bez preskočenih.
- 10/10 dodatnih provera na 150% fonta: 9 UI + novi API test za priloge.
  Završne izmene mapiranja fascikle i izdvojene navigacije proverene su u tom
  prolazu; pregledani su novi SR/light i EN/dark snimci. Font vraćen na 1.0.
- `npm run generate:contracts:check` prolazi za oba generisana klijenta, bez drifta.
- Trajni izveštaji i snimci:
  `/Users/danijel/Desktop/tapiz-lms-1.221026.7-a-qa/`.

- Release lint: 0 grešaka, 37 upozorenja i 7 hintova, isti nalazi kao prethodno izdanje.
- `:app:testDebugUnitTest :app:lintRelease :app:bundleRelease`: BUILD SUCCESSFUL.
- Potpis AAB-a je validan, sertifikat odgovara prethodnom LMS izdanju.
- Release koristi produkcioni API i web, LOCAL_TEST_MODE=false; Dex nema DEMO
  lozinku, debug entrypoint ili nove instrumentation fixture/test klase.
- AAB: `/Users/danijel/Desktop/tapiz-lms-1.221026.7-a.aab`.
- SHA256: `eecc83012d99010b32e05a8677b618a381621473f98a77e7674c88d8ffdc0dad`.

Posle objave na Play-u ukloniti `api.tapiz.site` sa Vercel projekta `tapiz-rest-api`.
