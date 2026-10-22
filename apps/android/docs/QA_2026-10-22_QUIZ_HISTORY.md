# LMS Android 1.221026.4-a — istorija kvizova i konkurentni keš

Obuhvat je samo LMS Android student/asistent. Isporuka ide direktno na main.

## Funkcija i pravila

Kviz ima odvojene akcije za pokretanje i Moje pokušaje. Istorija je dostupna i kada
je kviz zatvoren; pregled ne pravi novi pokušaj. Najbolji rezultat prati procenat
koji je izračunao API, a poeni čuvaju decimale. Predaja se prikazuje u vremenskoj
zoni uređaja. Detalji i objašnjenja dolaze isključivo iz API odgovora; dok ih API
ne objavi, Android prikazuje poruku da nisu dostupni. Prazna istorija ima zasebno stanje.

Učitava se samo izabrani kviz, pri otvaranju ili ručnom osvežavanju. Širenje detalja
ne šalje dodatne zahteve. Odgovori se ne keširaju na disku niti se unapred učitava
istorija svih kvizova. Promena/izlazak otkazuje stari zahtev; rekreacija čuva pregled.

## Optimizacija keša

Poništavanje ključa A sada čuva aktivni objedinjeni zahtev za ključ B. Završeni
zahtev sme da sačuva rezultat samo ako je još uvek registrovan za svoj ključ.
Stari zahtevi posle poništavanja/odjave ne mogu da prepišu svež podatak niti da
uklone aktivni zahtev nove sesije. Jedinični testovi proveravaju te trke, postojeću
zaštitu od starih podataka posle 401/403 i otkazivanje zahteva.

## Izolacija i provere

Lokalni API http://127.0.0.1:3101/api/, Docker MySQL 13306, lokalni Storage/MinIO,
samo DEMO predmeti i @demo.tapiz.local identiteti. QA sadržaj nastaje kroz ograničeni
idempotentni fixture. Posle predaje čeka se uobičajeni write-behind upis u MySQL.
Produkcioni servisi se ne koriste u funkcionalnim testovima. .local build blokira
spoljne hostove; release se zasebno gradi sa produkcionim URL-ovima bez override-a.

Novi API/UI testovi proveravaju oba rezultata zatvorenog kviza, neobjavljene detalje,
praznu istoriju, odsustvo tuđih pokušaja, najbolje poene, tačan/netačan odgovor,
širenje i zatvaranje detalja, rekreaciju aktivnosti, Back, osvežavanje i EN/dark prikaz.
Jedinični testovi dodatno pokrivaju promenu kviza tokom sporog zahteva, grešku/retry,
broj zahteva pri otvaranju detalja, autoritativne API procente i lokalno vreme/DST.

```sh
./gradlew :app:connectedDebugAndroidTest -PapiBaseUrl=http://127.0.0.1:3101/api/
./gradlew :app:testDebugUnitTest :app:lintRelease :app:bundleRelease
npm run typecheck --workspace=apps/api
npm run build --workspace=apps/api
npm run generate:contracts:check
```

## Rezultat

- 74/74 unit testa; 39/39 lokalnih API/UI testova (22 API + 17 UI).
- Posle završnog poravnanja dugmadi dodatno prolaze 2/2 ciljane UI provere.
- 7/7 UI provera na 150% fonta, uključujući obe nove istorije; skala vraćena na 1.0.
- Release lint: 0 grešaka, 37 upozorenja i 7 hintova. Kotlin kompilacija: 0 upozorenja.
- API typecheck i build prolaze. Idempotentni fixture je ponovo izvršen bez dupliranja istorije.
- Potpisani AAB: `/Users/danijel/Desktop/tapiz-lms-1.221026.4-a.aab` (versionCode 48).
- Potpis je validan; sertifikat odgovara prethodnom LMS izdanju. Bundle koristi produkcioni
  API i web, LOCAL_TEST_MODE=false, bez debug test entrypoint-a i DEMO lozinke u Dex-u.
- SHA256: `9eae2799ba205d0d1fc32049cbc5c130d2dbe5375c6cd952a397c44e6b9ba327`.
- Trajni izveštaji, logovi i slike: `/Users/danijel/Desktop/tapiz-lms-1.221026.4-a-qa/`.

Posle objave na Play-u ukloniti `api.tapiz.site` sa Vercel projekta `tapiz-rest-api`.
