# LMS Android 1.221026.3-a — deljenje kartica i učitavanje

Obuhvat je samo LMS student/asistent aplikacija. Isporuka ide na main.

## Funkcija preneta sa weba

Lični set može da dobije javni link za čitanje bez prijave. Android jasno objašnjava
javni pristup, prikazuje adresu i eventualni rok, kopira je u sistemski clipboard,
obnavlja istekli link i traži potvrdu pre opoziva. Odustajanje zadržava link.
Posle opoziva prethodna adresa prestaje da radi; novi link ima novi token.
Objavljeni asistentski setovi ostaju za čitanje. Linkovi u release-u koriste
https://tapizlms.vercel.app/public/flashcard-sets/<token>.

## Optimizacija

- Zajednički zahtevi i keš u novom FlashcardRepository: liste 60 s, sadržaj 30 s.
  Privatni i objavljeni setovi sa istim ID-jem imaju različite ključeve.
- Šest istovremenih čitanja liste u testu šalje jedan HTTP zahtev; tri čitanja
  sadržaja šalju jedan. Mutacije ciljano poništavaju odgovarajuće podatke.
- Izmena kartice ponovo čita samo kartice; promena broja kartica osvežava i broj
  na listi. Preimenovanje ne učitava sadržaj. Kreiranje nema duplo učitavanje.
- Dugme Osveži zaobilazi keš. Odjava briše sve keševe preko CacheModule.
- Stanje javnog linka se uvek čita uživo, bez keša. Tokeni se ne loguju niti čuvaju na disku.

## Izolacija i provere

API http://127.0.0.1:3101/api/, lokalni MySQL 13306, lokalni Storage/MinIO,
isključivo @demo.tapiz.local i DEMO predmeti. .local build blokira spoljne hostove,
uključujući auth refresh, preuzimanja i web linkove. Svi deljeni QA setovi se brišu.
Produkcija se ne koristi u funkcionalnim testovima. Release se gradi zasebno bez override-a.

API test proverava javno anonimno čitanje, zabranu drugom studentu, null rezultat,
opoziv (404), zamenu tokena, istek (410) i obnovu. UI testovi proveravaju upozorenje,
clipboard, odustajanje, potvrdu, ponovno kreiranje, Back i rekreaciju aktivnosti,
kao i istek/obnovu u engleskoj tamnoj temi. Ostali svakodnevni studentski i asistentski
tokovi ostaju u punom regresionom skupu. Dodatno se koristi sistemski font 150%.

```sh
./gradlew :app:connectedDebugAndroidTest -PapiBaseUrl=http://127.0.0.1:3101/api/
./gradlew :app:testDebugUnitTest :app:lintRelease :app:bundleRelease
npm run typecheck --workspace=apps/api
npm run build --workspace=apps/api
npm run generate:contracts:check
```

## Rezultat

- 64/64 unit testa; 36/36 lokalnih API/UI testova (21 API + 15 UI).
- 7/7 dodatnih UI provera na 150% fonta; sistemska skala vraćena na 1.0.
- Release lint: 0 grešaka, 37 upozorenja i 7 hintova. Kotlin kompilacija: 0 upozorenja.
- API typecheck i build prolaze. OpenAPI i oba SDK-a su regenerisani.
- Potpisani bundle: `/Users/danijel/Desktop/tapiz-lms-1.221026.3-a.aab` (versionCode 47).
- Potpis je validan, sertifikat odgovara prethodnom LMS izdanju. Release koristi produkcioni
  API i web, LOCAL_TEST_MODE=false, bez debug test entrypoint-a i DEMO lozinke u Dex-u.
- SHA256: `4a13fd5fedee12bf52f3a1094ee041c7d7a4b2ab27ce09c01913511011cb2d12`.
- Trajni izveštaji, logovi i slike: `/Users/danijel/Desktop/tapiz-lms-1.221026.3-a-qa/`.

Posle objave na Play-u ukloniti domen `api.tapiz.site` sa Vercel projekta `tapiz-rest-api`.
