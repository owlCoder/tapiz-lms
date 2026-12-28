# Prelazak na jedan repo: Vercel, domeni i posao posle puštanja

Servisi `pdf`, `excel`, `mail` i `storage` iz repoa `tapiz-services` sada su u
`tapiz-lms`, pod `services/`. Svaki i dalje ima svoj Vercel projekat i svoju
adresu. Tim na Vercelu je `ftn5`.

Ništa iz ovog uputstva nije urađeno na Vercelu, DNS-u niti u bazama.

## 1. Stanje po projektu

| Vercel projekat | Repo sada | Repo posle | Root Directory sada | Root Directory posle |
| --- | --- | --- | --- | --- |
| `tapiz` (web) | tapiz-lms | tapiz-lms | `apps/web` | `apps/web` |
| `tapiz-rest-api` | tapiz-lms | tapiz-lms | `apps/api` | `apps/api` |
| `tapiz-pdf-api` | tapiz-services | tapiz-lms | `pdf` | `services/pdf` |
| `tapiz-excel-api` | tapiz-services | tapiz-lms | `excel` | `services/excel` |
| `tapiz-mail-service` | tapiz-services | tapiz-lms | `mail` | `services/mail` |
| `tapiz-storage-service` | tapiz-services | tapiz-lms | `storage` | `services/storage` |
| `tapiz-mailbox-service` | tapiz-services | (gasi se) | `mailbox` | ne menja se |

Zajedničko za sve (provereno čitanjem podešavanja):

- "Include source files outside of the Root Directory in the Build Step" je
  uključeno i mora ostati uključeno: zavisnosti se instaliraju iz korena repoa,
  a servisi uvoze `packages/service-kit`.
- Production Branch je `main`, Node.js 24.x.
- "Ignored Build Step" u dashboardu propušta samo produkciju. `ignoreCommand` iz
  `vercel.json` ga zamenjuje i radi isto, uz preskakanje nepotrebnih buildova.
  U dashboardu ništa ne treba menjati.
- Env promenljive, domeni i adrese ostaju vezani za projekat i ne menjaju se
  prevezivanjem repoa.

### Kada se šta ponovo gradi

`scripts/vercel-ignore.sh` gradi samo produkciju, i samo ako se od poslednjeg
deploya promenio neki od ovih delova (uvek i `package.json`,
`package-lock.json` i sama skripta):

| Projekat | Delovi |
| --- | --- |
| web | `apps/web`, `packages/ui`, `packages/sdk/typescript` |
| API | `apps/api` |
| pdf, excel, mail | `services/<ime>`, `services/tsconfig.base.json`, `packages/service-kit` |
| storage | `services/storage`, `services/tsconfig.base.json` |

Ako prethodni commit nije poznat (prvi deploy posle prevezivanja) ili je isti
(Redeploy posle promene env promenljive), build se radi.

Pošto se preview buildovi preskaču, push grane ne pravi preview deploy.

## 2. Pre push-a

1. Odluči šta sa necommitovanim izmenama u `~/Desktop/tapiz-lms`.
2. Necommitovane izmene iz `~/Desktop/tapiz-services` (mejlovi) prenete su u
   `services/mail` i **nisu commitovane**. Ako treba da uđu, commituj ih pre
   koraka 4 za `tapiz-mail-service`, inače se mail servis gradi bez njih.
   Te izmene koriste logo sa `https://tapizlms.stative.nl/email-logo.png`, a taj
   fajl još nije dodat u git u `~/Desktop/tapiz-lms` (`apps/web/public/email-logo.png`):
   web sa njim mora biti pušten pre mail servisa.
3. Imaj na umu šta donosi ovo izdanje:
   - rad sa fajlovima je isključen (odeljak 5),
   - univerzitetska pošta je uklonjena iz web-a i API-ja,
   - paketi su preimenovani u `@stative/*`.

Šema LMS baze se ne menja, pa nema migracija.

## 3. Redosled prevezivanja

Kod mora biti na `main` pre nego što se bilo koji projekat preveže.

1. Spoji granu `monorepo` u `main` i pushuj. To odmah gradi i pušta `tapiz` i
   `tapiz-rest-api`, jer su već vezani za `tapiz-lms`.
2. Proveri web i API: prijava, predmet, evidencija prisustva, ocene, objave.
   `https://api.tapiz.site/api/health` mora da vrati 200.
3. Servise prevezuj jedan po jedan: `tapiz-pdf-api`, `tapiz-excel-api`,
   `tapiz-mail-service`, `tapiz-storage-service`. Dok se ne napravi novi deploy,
   stari i dalje radi.
4. Za svaki servis:
   1. Settings → Git → **Disconnect** (`tapiz-services`).
   2. **Connect Git Repository** → `owlCoder/tapiz-lms`.
   3. Settings → Build and Deployment → Root Directory: `services/<ime>`.
      Proveri da je "Include source files outside of the Root Directory" uključeno.
   4. Deployments → **Create Deployment** → `main`.
   5. U logu builda ne sme biti `error TS`. Proveri da adresa servisa na `/`
      vraća 200, pa probaj iz LMS-a: izvoz PDF-a, izvoz u Excel, mejl za reset
      lozinke na svoju adresu. Storage trenutno prijavljuje da baza nije dostupna
      (`/api/ready`); to nije posledica prevezivanja.
5. Kada sve radi, repo `tapiz-services` arhiviraj. Nemoj ga brisati dok ti treba
   povratak na staro.

Napomena: `services/pdf`, `services/excel` i `services/mail` u `package.json`
imaju `"engines": {"node": ">=18"}`, pa Vercel za njih bira najnoviji Node
umesto 24.x iz podešavanja. Tako je i sada u `tapiz-services`.

## 4. Povratak na staro

Po projektu, bez diranja koda:

1. Deployments → prethodni produkcioni deploy → **Instant Rollback**. Radi odmah.
   Posle toga Vercel ne dodeljuje domen novim deployima sve dok ne uradiš
   **Promote** (ili "Undo Rollback").
2. Za trajni povratak servisa: Settings → Git → Disconnect, ponovo poveži
   `tapiz-services` i vrati Root Directory (`pdf`, `excel`, `mail`, `storage`).

Web i API vraćaj zajedno: stari web zove rute za poštu koje novi API nema. Stari
API nema prekidač za fajlove, pa bi rad sa fajlovima opet bio uključen. Deploy
API-ja stariji od uklanjanja naplate zove mejl rute koje novi mail servis više
nema, pa tada vrati i mail servis.

## 5. Rad sa fajlovima (R2)

API promenljiva `FILE_STORAGE_ENABLED` je jedini prekidač. Sve osim `true` znači
isključeno, pa je produkcija posle deploya isključena i bez promene env-a.

Dok je isključeno:

- prilozi materijala i objava, fajlovi praktičnih zadataka i predaja, slike u
  dokumentima i prezentacijama, ZIP materijala i BYOS vraćaju 503
  `FILE_STORAGE_UNAVAILABLE`;
- web prikazuje "Servis za fajlove (R2) trenutno nije dostupan." i gasi dugmad za
  slanje i preuzimanje;
- materijali i objave koji imaju priloge ne mogu da se obrišu;
- dokumenti čiji je sadržaj u storage-u ne mogu da se otvore, menjaju, premeste
  ni obrišu;
- upozorenja o kvoti se ne šalju;
- rad sa fajlovima ne briše i ne menja njihove zapise u bazi. Brisanje celog
  predmeta, fakulteta ili studenta i dalje briše i povezane zapise.

Uključivanje (tek kada storage servis radi):

1. Storage projekat: ispravna baza (`DATABASE_URL`) i novi R2 ključ
   (`R2_PRIMARY_ACCESS_KEY_ID`, `R2_PRIMARY_SECRET_ACCESS_KEY`), pa Redeploy.
   `/api/ready` mora da prijavi da baza radi.
2. API projekat: `FILE_STORAGE_ENABLED=true`, uz postojeće `STORAGE_SERVICE_URL`
   i `STORAGE_SERVICE_SECRET`, pa Redeploy.
3. Probaj slanje i preuzimanje jednog fajla.

Šta biva sa starim zapisima:

- ako su objekti i storage baza sačuvani, sve radi kao pre;
- ako ih više nema (obrisana baza ili bucket), prilozi ostaju na spisku, a
  preuzimanje javlja grešku. Takvi dokumenti ostaju "nedostupni" i ne mogu se ni
  obrisati kroz aplikaciju. Šta sa njima je posebna odluka; ništa se ne briše
  automatski.

Dokumenti čiji je sadržaj upisan u LMS bazu (bez `content_file_id`) rade
normalno sve vreme.

### Čišćenje starih fajlova

`.github/workflows/storage-retention-cron.yml` je prenet sa isključenim
rasporedom (bio je ugašen i u starom repou). Kada storage proradi: vrati
`schedule`, pa u `tapiz-lms` postavi promenljivu `STORAGE_URL` i tajnu
`STORAGE_CRON_SECRET`.

## 6. Domeni

Novi hostovi su `api.tapizlms.stative.nl` (API) i
`storage.tapizlms.stative.nl` (storage). DNS zapisi za njih još ne postoje, a kod
ne zavisi od njih: žive adrese dolaze iz env promenljivih na Vercelu.

Redosled:

1. Vercel: `tapiz-rest-api` → Settings → Domains → dodaj
   `api.tapizlms.stative.nl`. Isto za `tapiz-storage-service` i
   `storage.tapizlms.stative.nl`.
2. Kod DNS provajdera za `stative.nl` dodaj po jedan `CNAME` (`api.tapizlms` i
   `storage.tapizlms`) sa vrednošću koju Vercel prikaže za taj domen.
3. Sačekaj da Vercel potvrdi domen i izda sertifikat. Proveri
   `https://api.tapizlms.stative.nl/api/health` i
   `https://storage.tapizlms.stative.nl/`.
4. Tek tada promeni env promenljive. U svakoj vrednosti menja se samo host,
   putanja ostaje ista:

   | Projekat | Promenljiva |
   | --- | --- |
   | `tapiz` | `VITE_TAPIZ_REST_API_URL` |
   | `tapiz` | `VITE_TAPIZ_STORAGE_API_URL` |
   | `tapiz-rest-api` | `STORAGE_SERVICE_URL` |

5. Redeploy `tapiz-rest-api`, pa `tapiz`.
6. Po želji u GitHub repou promeni `LMS_API_BASE_URL` (koriste je cron
   workflow-i).

Prijava na webu ne zavisi od ovoga: ide preko `/api/auth` na istom hostu, a
`apps/web/vercel.json` je prosleđuje na `tapiz-api-prod.vercel.app`.

### `api.tapiz.site` ostaje

Ne uklanjaj ga. Trenutne Android aplikacije koriste
`https://tapiz-api-prod.vercel.app/api/`, ali verzije izdate pre 2026-10-21
(pre commita `033cfe0d1`) koriste `https://api.tapiz.site/api/`. Ukloni ga tek
kada takvih više nema u upotrebi.

`storage.tapiz.site` već ne radi (`DEPLOYMENT_NOT_FOUND`).

## 7. Posle puštanja: univerzitetska pošta

Uradi tek kada ti povratak na staro izdanje više ne treba.

1. Obriši Vercel projekat `tapiz-mailbox-service`.
2. Obriši njegovu MySQL bazu. U njoj su **šifrovane lozinke poštanskih naloga
   korisnika**, a ključ (`MAILBOX_CRED_KEY`) je u env-u tog projekta.
3. U `tapiz-rest-api` ukloni `MAILBOX_SERVICE_URL` i `MAILBOX_SERVICE_SECRET`.

Servis `mail`, koji šalje mejlove (2FA, reset lozinke, obaveštenja), ostaje.

## 8. Ostalo za čišćenje

- `VALKEY_URL` na `tapiz-pdf-api` i `tapiz-excel-api` se više ne čita.
