# tapiz-services

Monorepo serverless mikroservisa za Tapiz platformu. Spojeno iz 4 ranije odvojena repoa (juni 2026).

Svaki servis je samostalan Hono app, deploy-uje se na Vercel iz svog podfoldera (Root Directory).

## Servisi

| Folder | Paket | Opis | Produkcija |
|---|---|---|---|
| [`pdf/`](pdf/) | `tapiz-pdf-service` | Generisanje PDF-a | tapiz-pdf-api.vercel.app |
| [`excel/`](excel/) | `tapiz-excel-service` | Excel izvoz | evident-excel-api.vercel.app |
| [`mail/`](mail/) | `tapiz-mail-service` | Transakcioni email | tapiz-mail-service.vercel.app |
| [`storage/`](storage/) | `tapiz-storage-service` | Skladištenje fajlova | tapiz-storage-service.vercel.app |

## Lokalni razvoj

```bash
npm install               # instalira sve workspace-ove
npm run dev:pdf           # ili dev:excel / dev:mail / dev:storage
```

Svaki servis: kopiraj `.env.example` → `.env` u njegovom folderu.

## Deploy

Svaki servis je zaseban Vercel projekat sa **Root Directory** = ime foldera (`pdf`/`excel`/`mail`/`storage`).
Produkcioni URL-ovi i env varijable su nepromenjeni nakon migracije sa zasebnih repoa.

## Konvencije

Vidi `CLAUDE.md` u korenu (zajednička pravila) i po-servisu (specifičnosti).
