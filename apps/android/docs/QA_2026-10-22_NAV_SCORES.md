# LMS Android 1.221026.2-a — navigacija i poeni

Isporuka ide direktno na `main`. Obuhvaćen je LMS klijent za studenta i asistenta;
Admin aplikacija ostaje van ovog prolaza. Postojeći PR-only CI sada cilja samo
`main`, uz proveru oba generisana klijenta.

## Dorade

- Tema, jezik i filteri predmeta koriste zajedničke neutralne tabove. Kontrole
  imaju tab/radio ulogu i izabrano stanje, bez dupliranog čitanja ikonice i naziva.
  Dugački nazivi se prelamaju; opcije u redu imaju jednaku visinu.
- Donja navigacija ima jasnu semantiku izabrane stranice. Na većem fontu koristi
  poravnate blokove teksta u dva reda i prilagodljivu visinu. QR disk ostaje ceo.
- Profil i meni imaju lokalizovane nazive. Zajedničke kartice i kružna dugmad
  koriste jedan stvarni cilj za pritisak i klik umesto dodatnog praznog klika.
- Asistentski predmeti koriste neutralne inicijale i čitljivu šifru predmeta.
- Poeni imaju višeredne naslove, jasne metapodatke i stanje prošireno/skupljeno.
  Samo zaglavlje skuplja listu; dodirivanje rezultata je ne zatvara.
- Pregled poena prati `apps/web/src/features/grades/components/SheetCard.tsx`.
  Ćelije i formule ostaju izračunate na API-ju. Ako postoji formula nastavnika,
  Android ne dodaje njen rezultat ponovo na ulazne vrednosti. Sažetak se prikazuje
  samo za najmanje dve numeričke kolone sa pozitivnim maksimumom.
- Prag prati eksplicitnu vrednost, uključujući nulu, ili web podrazumevanih 51%
  maksimuma, zaokruženo na dve decimale. Nedostajuće vrednosti ne ispunjavaju uslov.
  Tekstualne i numeričke kolone bez maksimuma ne ulaze u sažetak. Sažetak nije ocena.

## Provera

Koriste se lokalni API na `http://127.0.0.1:3101/api/`, MySQL na portu 13306,
lokalni Storage i MinIO. Svi identiteti su `@demo.tapiz.local`, a predmeti DEMO.
`.local` build odbija spoljne hostove i linkove. Funkcionalne provere ne koriste
produkcione servise. Release se zasebno gradi bez override-a sa produkcionim URL-om.

UI testovi pokrivaju oba jezika i teme, izabrane tabove, oba korisnička tipa,
stvarne vrednosti poena, otvaranje/skupljanje liste i postojeće dnevne tokove.
Provera na 150% koristi stvarni sistemski font i proverava rezultat merenja
teksta navigacije. Skala se u `finally` vraća na početnu vrednost; izbor jezika
se takođe vraća posle testa. Slike se prave posle smirivanja Compose/platform UI-ja.

Regresije za sažetak pokrivaju formule, tekstualne/neograničene kolone, nepostojeći
red, prazne rezultate, eksplicitnu nulu, zaokruživanje i decimalne/velike vrednosti.

```sh
./gradlew :app:connectedDebugAndroidTest -PapiBaseUrl=http://127.0.0.1:3101/api/
./gradlew :app:testDebugUnitTest :app:lintRelease :app:bundleRelease
```

Pozive sa različitim API konfiguracijama izvršavati redom. Lozinke, keystore i
`keystore.properties` ostaju lokalni i ignorisani. Kamera, biometrija na fizičkom
telefonu i ručno korišćenje TalkBack-a nisu potvrđeni ovim emulator prolazom.

## Rezultati

- Verzija **1.221026.2-a**, versionCode **46**.
- Unit: **57/57**; lokalni API/UI: **33/33** (20 API, 13 UI), bez preskočenih testova.
- Font 150%: **5/5**, uključujući SR/EN navigaciju bez odsečenog teksta; početna skala 1.0 je vraćena.
- Lint release: **0 grešaka**, 37 upozorenja i 7 sugestija.
- Potpisani bundle uspešno napravljen; sertifikat odgovara prethodnom LMS izdanju.
- U bundle-u su produkcione adrese i nema debug test zavisnosti ni demo lozinke.
- AAB: `~/Desktop/tapiz-lms-1.221026.2-a.aab`.
- SHA-256: `109e159a06d2223e8f3ea1c5bc36e993dbf9697eecb754a7545d79cc40f8e340`.

HTML/JUnit rezultati, slike i logovi su u `~/Desktop/tapiz-lms-1.221026.2-a-qa/`.
Posle Play objave ukloniti `api.tapiz.site` sa Vercel projekta `tapiz-rest-api`.
