# Prelazak na jedan repo: Vercel, fajlovi i posao posle puštanja

Servisi `pdf`, `excel` i `mail` iz repoa `tapiz-services` sada su u `tapiz-lms`,
pod `services/`. Svaki i dalje ima svoj Vercel projekat i svoju adresu. Servis za
fajlove (`storage`) spojen je u API, a univerzitetska pošta (`mailbox`) je
uklonjena. Tim na Vercelu je `ftn5`.

Ništa iz ovog uputstva nije urađeno na Vercelu, DNS-u, Cloudflare-u niti u bazama.

## 1. Stanje po projektu

| Vercel projekat | Repo sada | Repo posle | Root Directory sada | Root Directory posle |
| --- | --- | --- | --- | --- |
| `tapiz` (web) | tapiz-lms | tapiz-lms | `apps/web` | `apps/web` |
| `tapiz-rest-api` | tapiz-lms | tapiz-lms | `apps/api` | `apps/api` |
| `tapiz-pdf-api` | tapiz-services | tapiz-lms | `pdf` | `services/pdf` |
| `tapiz-excel-api` | tapiz-services | tapiz-lms | `excel` | `services/excel` |
| `tapiz-mail-service` | tapiz-services | tapiz-lms | `mail` | `services/mail` |
| `tapiz-storage-service` | tapiz-services | (gasi se) | `storage` | ne menja se |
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

Ako prethodni commit nije poznat (prvi deploy posle prevezivanja) ili je isti
(Redeploy posle promene env promenljive), build se radi.

Pošto se preview buildovi preskaču, push grane ne pravi preview deploy.

## 2. Pre push-a

1. Odluči šta sa necommitovanim izmenama u `~/Desktop/tapiz-lms`. Commitovi koji
   su na `main` ušli posle odvajanja grane `monorepo` ostaju: grana se spaja u
   `main`, ne zamenjuje ga.
2. Necommitovane izmene iz `~/Desktop/tapiz-services` (mejlovi) prenete su u
   `services/mail` i **nisu commitovane**. Ako treba da uđu, commituj ih pre
   prevezivanja `tapiz-mail-service`, inače se mail servis gradi bez njih.
   Te izmene koriste logo sa `https://tapizlms.stative.nl/email-logo.png`, a taj
   fajl još nije dodat u git u `~/Desktop/tapiz-lms` (`apps/web/public/email-logo.png`):
   web sa njim mora biti pušten pre mail servisa.
3. Imaj na umu šta donosi ovo izdanje:
   - rad sa fajlovima je isključen dok ga ne uključiš (odeljak 6),
   - servis za fajlove je deo API-ja i ima nove, prazne tabele,
   - univerzitetska pošta je uklonjena iz web-a i API-ja,
   - paketi su preimenovani u `@stative/*`.
4. LMS baza dobija migraciju (odeljak 3).

## 3. Migracija baze

Traži tvoje odobrenje i **mora da se primeni pre push-a na `main`**, jer push
odmah pušta novi API, a on čita nove tabele (čišćenje dnevnika, admin ekran
skladišta).

`apps/api/drizzle/0010_file_storage.sql` samo dodaje sedam tabela `storage_*`.
Postojeće tabele i podatke ne menja, pa ih stari API ne primećuje.

1. Napravi rezervnu kopiju produkcione baze i proveri da može da se pročita.
2. U `apps/api` postavi `DB_HOST`, `DB_PORT`, `DB_USER`, `DB_PASSWORD`,
   `DB_NAME` i `DB_SSL=true` za produkcionu bazu (vrednosti unesi u svom
   terminalu, ne upisuj ih u fajlove u repou).
3. `npm run db:migrate`
4. Proveri: `SHOW TABLES LIKE 'storage\_%';` mora da vrati sedam tabela.

Migracija je proverena na MySQL 8.4 i na TiDB-u (`npm run test:tidb`).

## 4. Redosled puštanja

Kod mora biti na `main` pre nego što se bilo koji projekat preveže.

1. Migracija (odeljak 3).
2. Spoji granu `monorepo` u `main` i pushuj. To odmah gradi i pušta `tapiz` i
   `tapiz-rest-api`, jer su već vezani za `tapiz-lms`.
3. Proveri web i API: prijava, predmet, evidencija prisustva, ocene, objave.
   `https://tapiz-api-prod.vercel.app/api/health` mora da vrati 200. Ekrani sa
   fajlovima prikazuju "Servis za fajlove (R2) trenutno nije dostupan."
4. Servise prevezuj jedan po jedan: `tapiz-pdf-api`, `tapiz-excel-api`,
   `tapiz-mail-service`. Dok se ne napravi novi deploy, stari i dalje radi.
5. Za svaki od ta tri servisa:
   1. Settings → Git → **Disconnect** (`tapiz-services`).
   2. **Connect Git Repository** → `owlCoder/tapiz-lms`.
   3. Settings → Build and Deployment → Root Directory: `services/<ime>`.
      Proveri da je "Include source files outside of the Root Directory" uključeno.
   4. Deployments → **Create Deployment** → `main`.
   5. U logu builda ne sme biti `error TS`. Proveri da adresa servisa na `/`
      vraća 200, pa probaj iz LMS-a: izvoz PDF-a, izvoz u Excel, mejl za reset
      lozinke na svoju adresu.
6. Kada sve radi, repo `tapiz-services` arhiviraj. Nemoj ga brisati dok ti treba
   povratak na staro.

Napomena: `services/pdf`, `services/excel` i `services/mail` u `package.json`
imaju `"engines": {"node": ">=18"}`, pa Vercel za njih bira najnoviji Node
umesto 24.x iz podešavanja. Tako je i sada u `tapiz-services`.

## 5. Povratak na staro

Po projektu, bez diranja koda:

1. Deployments → prethodni produkcioni deploy → **Instant Rollback**. Radi odmah.
   Posle toga Vercel ne dodeljuje domen novim deployima sve dok ne uradiš
   **Promote** (ili "Undo Rollback").
2. Za trajni povratak servisa: Settings → Git → Disconnect, ponovo poveži
   `tapiz-services` i vrati Root Directory (`pdf`, `excel`, `mail`).

Web i API vraćaj zajedno: stari web zove rute koje novi API nema. Uz to:

- stari API zove `tapiz-storage-service` i nema prekidač za fajlove, pa taj
  projekat i env promenljive `STORAGE_SERVICE_*` ne briši dok povratak može da
  zatreba;
- fajlove poslate posle uključivanja novog skladišta stari API ne vidi;
- tabele `storage_*` mogu da ostanu;
- deploy API-ja stariji od uklanjanja naplate zove mejl rute koje novi mail
  servis više nema, pa tada vrati i mail servis.

## 6. Rad sa fajlovima (R2)

API promenljiva `FILE_STORAGE_ENABLED` je jedini prekidač. Sve osim `true` znači
isključeno, pa je produkcija posle deploya isključena i bez promene env-a.
Isključeno je i ako nedostaje ime bucketa ili ključ.

Dok je isključeno:

- prilozi materijala i objava, fajlovi praktičnih zadataka i predaja, slike u
  dokumentima i prezentacijama i ZIP materijala vraćaju 503
  `FILE_STORAGE_UNAVAILABLE`;
- web prikazuje poruku i gasi dugmad za slanje i preuzimanje;
- materijali i objave koji imaju priloge ne mogu da se obrišu;
- dokumenti čiji je sadržaj u skladištu ne mogu da se otvore, menjaju, premeste
  ni obrišu;
- upozorenja o kvoti se ne šalju;
- rad sa fajlovima ne briše i ne menja njihove zapise u bazi. Brisanje celog
  predmeta, fakulteta ili studenta i dalje briše i povezane zapise.

### Uključivanje

Stari bucket i baza servisa za fajlove više ne postoje, pa se počinje od praznog.

1. Cloudflare → R2 → **Create bucket** (npr. `tapiz-lms`). Javni pristup ostaje
   isključen.
2. Bucket → Settings → **CORS Policy**:

   ```json
   [
     {
       "AllowedOrigins": ["https://tapizlms.stative.nl", "https://tapizlms.vercel.app"],
       "AllowedMethods": ["GET", "HEAD"],
       "AllowedHeaders": ["*"],
       "MaxAgeSeconds": 3600
     }
   ]
   ```

   U `AllowedOrigins` upiši sve adrese sa kojih se otvara web (iste kao u
   `CLIENT_URL` API-ja). Pregledač čita fajlove direktno iz bucketa (slike i izvoz
   u PDF). Slanje ide preko API-ja, pa `PUT` nije potreban; dodaj `PUT` tek ako se
   jednog dana uvede slanje direktno iz pregledača.
3. R2 → **Manage API Tokens** → token sa dozvolom "Object Read & Write" samo za
   taj bucket. Zapiši Access Key ID i Secret Access Key.
4. Vercel → `tapiz-rest-api` → Environment Variables (Production):

   | Promenljiva | Vrednost |
   | --- | --- |
   | `FILE_STORAGE_ENABLED` | `true` |
   | `STORAGE_S3_ENDPOINT` | `https://<account id>.r2.cloudflarestorage.com` |
   | `STORAGE_S3_BUCKET` | ime bucketa |
   | `STORAGE_S3_REGION` | `auto` |
   | `STORAGE_S3_ACCESS_KEY_ID` | iz koraka 3 |
   | `STORAGE_S3_SECRET_ACCESS_KEY` | iz koraka 3 |

5. Po želji, stvarna potrošnja sa Cloudflare-a: Cloudflare → My Profile → API
   Tokens → Create Custom Token, samo dozvola **Account → Account Analytics →
   Read**. To je poseban token, ne R2 ključ. Na istom Vercel projektu dodaj
   `CLOUDFLARE_ACCOUNT_ID` i `CLOUDFLARE_ANALYTICS_TOKEN`.
6. Redeploy `tapiz-rest-api`.
7. Proveri: prilog na materijalu (slanje i preuzimanje), slika u dokumentu, admin
   ekran potrošnje skladišta. Na ekranu piše da li su brojke sa Cloudflare-a.

### Ograničenja

- Slanje i preuzimanje se zaustavljaju na 90% besplatnog R2 plana (10 GB, milion
  operacija klase A i deset miliona klase B mesečno). Admin može da spusti
  granice, ne može da ih podigne ni ukloni.
- Besplatni plan važi po Cloudflare nalogu. Sa analitičkim tokenom se zato računa
  potrošnja **svih bucketa na nalogu**, i onih koje koriste druge aplikacije.
  Brojke kasne; uzima se veća od Cloudflare-ove i LMS-ove. Ako Cloudflare ne
  odgovori, računa se samo LMS-ova.
- Fajl ide kroz API, a Vercel funkcija prima najviše 4,5 MB po zahtevu. Veći
  fajlovi u produkciji ne prolaze (tako je i pre ove izmene).

### Stari zapisi

Prilozi, predaje, slike i dokumenti koji upućuju na fajlove starog servisa ostaju
na spisku, ali se prikazuju kao nedostupni. Takvi dokumenti su samo za čitanje
(prazni) i ne mogu se obrisati kroz aplikaciju. Šta sa njima je posebna odluka;
ništa se ne briše automatski.

Dokumenti čiji je sadržaj upisan u LMS bazu (bez `content_file_id`) rade
normalno sve vreme.

### Zakazani poslovi

- Fajlovi se više ne brišu po starosti. Workflow
  `storage-retention-cron.yml` (već je bio bez rasporeda) je uklonjen.
- `retention-cron.yml` briše i dnevnik skladišta stariji od 12 meseci, a kao i
  ranije uklanja verzije sadržaja dokumenata na koje ništa ne upućuje.
- `storage-quota-alerts.yml` šalje upozorenja o kvotama.
- Novi cron endpoint ni nova tajna nisu potrebni.

## 7. Posle puštanja: gašenje starih servisa

Uradi tek kada ti povratak na staro izdanje više ne treba.

Servis za fajlove:

1. Obriši Vercel projekat `tapiz-storage-service`.
2. U `tapiz-rest-api` ukloni `STORAGE_SERVICE_URL` i `STORAGE_SERVICE_SECRET`.
3. U `tapiz` ukloni `VITE_TAPIZ_STORAGE_API_URL` i
   `VITE_TAPIZ_STORAGE_DEFAULT_PROVIDER_ID`.
4. Ako u Cloudflare-u još postoji stari R2 token, opozovi ga. U GitHub repou
   obriši `STORAGE_URL` i `STORAGE_CRON_SECRET` ako su postavljeni.

Univerzitetska pošta:

1. Obriši Vercel projekat `tapiz-mailbox-service`.
2. Obriši njegovu MySQL bazu. U njoj su **šifrovane lozinke poštanskih naloga
   korisnika**, a ključ (`MAILBOX_CRED_KEY`) je u env-u tog projekta.
3. U `tapiz-rest-api` ukloni `MAILBOX_SERVICE_URL` i `MAILBOX_SERVICE_SECRET`.

Servis `mail`, koji šalje mejlove (2FA, reset lozinke, obaveštenja), ostaje.

## 8. Domen API-ja

Novi host je `api.tapizlms.stative.nl`. DNS zapis za njega još ne postoji, a kod
ne zavisi od njega: žive adrese dolaze iz env promenljivih na Vercelu. Poseban
host za fajlove nije potreban, jer su deo API-ja.

1. Vercel: `tapiz-rest-api` → Settings → Domains → dodaj
   `api.tapizlms.stative.nl`.
2. Kod DNS provajdera za `stative.nl` dodaj `CNAME` `api.tapizlms` sa vrednošću
   koju Vercel prikaže za taj domen.
3. Sačekaj da Vercel potvrdi domen i izda sertifikat. Proveri
   `https://api.tapizlms.stative.nl/api/health`.
4. Tek tada u `tapiz` promeni host u `VITE_TAPIZ_REST_API_URL` (putanja ostaje
   ista) i uradi Redeploy.
5. U GitHub repou proveri `LMS_API_BASE_URL` (koriste je cron workflow-i): mora
   da bude adresa koja radi.

Prijava na webu ne zavisi od ovoga: ide preko `/api/auth` na istom hostu, a
`apps/web/vercel.json` je prosleđuje na `tapiz-api-prod.vercel.app`.

## 9. Ostalo za čišćenje

- `VALKEY_URL` na `tapiz-pdf-api` i `tapiz-excel-api` se više ne čita.
