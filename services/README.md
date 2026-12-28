# Servisi

Serverless mikroservisi za Tapiz LMS. Svaki je samostalan Hono app i svaki se deploy-uje kao
zaseban Vercel projekat.

## Servisi

| Folder | Paket | Opis | Vercel projekat |
|---|---|---|---|
| [`pdf/`](pdf/) | `tapiz-pdf-service` | Generisanje PDF-a | `tapiz-pdf-api` |
| [`excel/`](excel/) | `tapiz-excel-service` | Excel izvoz | `tapiz-excel-api` |
| [`mail/`](mail/) | `tapiz-mail-service` | Transakcioni email | `tapiz-mail-service` |
| [`storage/`](storage/) | `tapiz-storage-service` | Skladištenje fajlova | `tapiz-storage-service` |

## Lokalni razvoj

Sve komande se pokreću iz korena repoa.

```bash
npm install               # instalira sve workspace-ove i gradi @stative/service-kit
npm run dev:pdf           # ili dev:excel / dev:mail / dev:storage
```

Svaki servis: kopiraj `.env.example` u `.env` u njegovom folderu.

Docker slike se grade iz korena repoa: `docker build -f services/<servis>/Dockerfile .`

## Deploy

**Root Directory** Vercel projekta je `services/<folder>`. Podešavanja i redosled koraka su u
[`docs/monorepo-vercel.md`](../docs/monorepo-vercel.md).

## Konvencije

Zajednička pravila su u [`CLAUDE.md`](CLAUDE.md), a posebna u `<servis>/CLAUDE.md`.
