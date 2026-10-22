# LMS Android 1.221026.1-a — UI polish

Obuhvat je samo LMS Android, student i asistent. Isporuka ide na `main`.
Prethodni funkcionalni prolaz opisan je u `QA_2026-10-22.md`.

## Izmene

- Kraći pozdrav i mirnije prečice predmeta, sa levim poravnanjem i jednakim
  visinama u redu kada se naziv prelomi.
- Zajedničke navigacione kartice sa naslovom, metapodacima i strelicom.
  Vertikalni sadržaj koristi `ContentCard`: osnovni `GlassCard` je `Box`, pa su
  njegovi direktni tekstovi i akcije ranije mogli da se preklope.
- Ispiti prikazuju status prijave, datum, lokaciju, kapacitet i rok; odjava i
  brisanje koriste zajednički blagi crveni stil.
- Učenje ima prednost nad upravljanjem karticama. Prethodna/sledeća imaju
  odgovarajuće strelice, a set i kartica jasno odvojene nazive akcija.
- Posle čuvanja kartice uvek se prikaže pitanje. Reset prati potvrđenu mutaciju,
  pa ponašanje više ne zavisi od brzine API-ja i spajanja UI frejmova.
- Podešavanja obaveštenja imaju stalno vidljivo čuvanje i oznaku nesačuvanih
  izmena. Pauziranje obaveštenja ne može da označi nacrt kategorija sačuvanim.
- Ceo red prekidača je dodirljiv. Dugmad imaju jedan pristupačan cilj,
  ispravno neaktivno stanje i prostor za prelom dugačkih naziva. Izbor predmeta
  podržava dva reda; dugački naslovi panela ograničeni su na tri reda.

## Lokalna provera

API je `http://127.0.0.1:3101/api/`, MySQL `127.0.0.1:13306`; fajlovi koriste
lokalni Storage i MinIO. Testovi koriste samo `@demo.tapiz.local` identitete i
DEMO predmete. `.local` build blokira spoljne hostove i spoljne linkove.
Produkcioni podaci i servisi nisu korišćeni za funkcionalno testiranje.

UI provere pokrivaju prijavu, navigaciju, svetlu/tamnu temu, ispite, izmenu i
preimenovanje kartica, objave, materijale, praktični rad, kalendar i obaveštenja.
Posebne regresije proveravaju da se datumi kalendara ne preklapaju sa naslovom,
da su prečice jednake visine i da pauza ne sačuva nacrt kategorija. Izmene demo
preferenci i pauze vraćaju se posle testa. Font se posle uvećane provere vraća
na početnu vrednost.

Gradle pozivi za lokalnu i release konfiguraciju izvršavaju se redom:

```sh
./gradlew :app:connectedDebugAndroidTest -PapiBaseUrl=http://127.0.0.1:3101/api/
./gradlew :app:testDebugUnitTest :app:lintRelease :app:bundleRelease
```

Kamera fizičkog uređaja, hardverska biometrija i objava na Play-u nisu obuhvaćene
ovim emulator prolazom. Signing konfiguracija ostaje lokalna i ignorisana.


## Potvrđeni testovi

- `versionName`: **1.221026.1-a**; `versionCode`: **45**.
- Jedinični testovi: **51/51**.
- Lokalni uređaj: **31/31**, bez preskočenih testova (20 API i 11 UI tokova).
- Završna provera sa fontom 130%: **5/5**. Početna skala 1.0 je vraćena.
- Slike svetle/tamne teme, dugačkih naslova i fonta 130% pregledane su ručno.

HTML/JUnit izveštaji, logovi i slike čuvaju se u
`~/Desktop/tapiz-lms-1.221026.1-a-qa/`.

## Release paket

- `:app:lintRelease`: **0 grešaka**, 38 upozorenja i 7 sugestija.
- `:app:bundleRelease`: uspešno; potpis potvrđen i odgovara prethodnom LMS izdanju.
- Release koristi produkcione Vercel API/web adrese. U AAB-u nema debug test ulaza ni demo lozinke.
- AAB: `~/Desktop/tapiz-lms-1.221026.1-a.aab`.
- SHA-256: `0aa65a88dcd734987337e62bce0f39ba90b83a3fdf57295845509459de25ea94`.

Posle objave na Play-u ukloniti `api.tapiz.site` sa Vercel projekta `tapiz-rest-api`.
