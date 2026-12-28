# Rad sa fajlovima (R2)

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

## Uključivanje

1. Cloudflare → R2 → **Create bucket** (npr. `tapiz-lms`). Javni pristup ostaje
   isključen.
2. Bucket → Settings → **CORS Policy**:

   ```json
   [
     {
       "AllowedOrigins": ["https://lms.example.org"],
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
4. U okruženju API-ja (na Vercelu: Environment Variables, Production) postavi:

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
   Read**. To je poseban token, ne R2 ključ. U okruženju API-ja dodaj
   `CLOUDFLARE_ACCOUNT_ID` i `CLOUDFLARE_ANALYTICS_TOKEN`.
6. Ponovo pusti API.
7. Proveri: prilog na materijalu (slanje i preuzimanje), slika u dokumentu, admin
   ekran potrošnje skladišta. Na ekranu piše da li su brojke sa Cloudflare-a.

## Ograničenja

- Slanje i preuzimanje se zaustavljaju na 90% besplatnog R2 plana (10 GB, milion
  operacija klase A i deset miliona klase B mesečno). Admin može da spusti
  granice, ne može da ih podigne ni ukloni.
- Besplatni plan važi po Cloudflare nalogu. Sa analitičkim tokenom se zato računa
  potrošnja **svih bucketa na nalogu**, i onih koje koriste druge aplikacije.
  Brojke kasne; uzima se veća od Cloudflare-ove i LMS-ove. Ako Cloudflare ne
  odgovori, računa se samo LMS-ova.
- Fajl ide kroz API, a Vercel funkcija prima najviše 4,5 MB po zahtevu. Veći
  fajlovi u produkciji ne prolaze (tako je i pre ove izmene).
