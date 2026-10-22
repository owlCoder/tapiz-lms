# LMS Android 1.221026.6-a — prijave i uređaji

Obuhvat je samo LMS Android student/asistent. Isporuka ide na main.

## Funkcija i poravnanje

Obe uloge dobijaju „Prijave i uređaji” u zajedničkim, pretraživim Podešavanjima.
Aktivni uređaji prikazuju poslednju aktivnost, početak/istek prijave i API oznaku
trenutnog uređaja. Pojedinačna odjava i odjava ostalih imaju potvrdu. Odjava ovog
uređaja prekida server sesiju, čisti lokalne tokene, keš profila i ostale sesijske
podatke kroz postojeći logout, pa root navigacija vraća login ekran.

Istorija prikazuje datum u lokalnoj zoni, opis uređaja, način prijave i API status
nov/prepoznat uređaj. Mreža se prikazuje samo ako API pošalje svoj skraćeni prefiks;
nema geolokacijskih poziva niti identifikatora hardvera. SR/EN, svetla/tamna tema,
pretraga i potvrda ostaju upotrebljivi posle rekreacije aktivnosti.

## Optimizacije i ugovori

- Četiri postojeće auth operacije dobijaju Android target. Oblik/autorizacija API-ja
  ostaju postojeći; Kotlin SDK je regenerisan, bez ručnih izmena generated koda.
- UUID serializer je registrovan na istom Retrofit/Json runtime-u. Display projekcije
  se mapiraju direktno iz SDK modela, bez JSON encode/decode koraka po stavci.
- Skrivena kartica se ne učitava unapred. Paralelni klikovi Refresh dele aktivno
  učitavanje; ponovni izbor već učitane kartice ne ponavlja poziv u istom pregledu.
- Na resume se osvežava izabrana kartica, a skrivena se ponovo proverava pri otvaranju.
  Pretraga je lokalna, liste su lazy i istorija/prijave se ne keširaju na disku.
- Posle odjave drugog uređaja sledi jedan GET za autoritativni spisak. Posle odjave
  ovog uređaja nema dodatnog zaštićenog čitanja ili ponovne odjave preko API-ja.
- AndroidClientIdentity označava obične i refresh zahteve kao LMS Android, uz grubi
  User-Agent bez hardverskih podataka. API ga sada razlikuje od web pregledača.

## Lokalna izolacija i provere

Funkcionalne provere koriste samo http://127.0.0.1:3101/api/, Docker MySQL na
127.0.0.1:13306 i @demo.tapiz.local identitete. Posebni browser klijenti u
instrumentation testovima nemaju automatski refresh i zatvaraju svoje DEMO prijave.
API testovi za odjavu koriste student23/student24 i DEMO asistenta. Produkcija se
ne koristi u funkcionalnim proverama; .local build blokira spoljne hostove.

MockWebServer proverava contextual UUID, nullable podatke, živa čitanja, tačne
DELETE/POST putanje, app identitet, očuvanje eksplicitnog QR-confirm zaglavlja i čišćenje lokalne prijave samo posle uspešne
odjave ovog uređaja. VM testovi proveravaju broj zahteva, lazy tabove, resume,
dvostruki klik, otkazivanje, neuspeh/retry, nestalu potvrdu i API current marker.

Lokalni API test proverava vlasništvo istorije i odjave, stvarni 401 za odjavljeni
access i refresh token, bulk odjavu uz očuvan trenutni uređaj i čišćenje keširanog
profila pre prijave drugog DEMO korisnika. UI prolazi kroz Podešavanja, otkazivanje,
rekreaciju potvrde, pojedinačnu/bulk odjavu, istoriju/pretragu i povratak na login.

```sh
./gradlew :app:connectedDebugAndroidTest -PapiBaseUrl=http://127.0.0.1:3101/api/
./gradlew :app:testDebugUnitTest :app:lintRelease :app:bundleRelease
npm run typecheck --workspace=apps/api
npm run build --workspace=apps/api
npm run generate:contracts:check
```

## Rezultat

- 90/90 unit testova, bez preskočenih; Kotlin kompilacija bez upozorenja.
- 48/48 lokalnih API/UI provera (25 API + 23 UI), bez preskočenih.
- 10/10 UI provera na 150% sistemskog fonta, uključujući sve tri nove account
  provere. Skala je vraćena na 1.0. Pregledani su SR/light i EN/dark snimci.
- Regresioni paket proverava i web QR prijavu: eksplicitno `qr-confirm` zaglavlje
  ostaje sačuvano uz novu podrazumevanu oznaku Android klijenta.
- Release lint: 0 grešaka, 37 upozorenja i 7 hintova; isti nalazi kao prethodno izdanje.
- API typecheck i build prolaze. Potpisani release koristi produkcioni API i web,
  LOCAL_TEST_MODE=false, bez debug entrypoint-a ili DEMO lozinke u Dex-u.
- AAB: `/Users/danijel/Desktop/tapiz-lms-1.221026.6-a.aab` (versionCode 50).
- Potpis je validan; sertifikat odgovara prethodnom LMS izdanju.
- SHA256: `43c9e2e9b2a8ad3859abf17a52e8af899a3974bac757c3ef5025a368c5043bd9`.
- Trajni izveštaji, logovi, slike i release metadata:
  `/Users/danijel/Desktop/tapiz-lms-1.221026.6-a-qa/`.

Posle objave na Play-u ukloniti `api.tapiz.site` sa Vercel projekta `tapiz-rest-api`.
