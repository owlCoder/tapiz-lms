import { Hono } from "hono";
import type { Context } from "hono";
import { DeckBodySchema } from "../schemas/deck.schema";
import { generateDeckPdf } from "../generators/deck.generator";
import { asciiFilename } from "../helpers/text";

export const deckRouter = new Hono();

/*
 * Server-to-server only, same x-api-secret convention as invoiceRoute.ts and timetableRoute.ts.
 *
 * Unlike the browser-called export routes (scoresheet, forms, stats), a deck is not public
 * content: access is governed by `DeckAccessPolicy.loadWithPermission` in apps/api (owner, or an
 * explicit direct/folder-inherited share). Only apps/api can evaluate that, so the deck body
 * reaches this service already authorized — exposing this route to the browser would let anyone
 * who can guess a payload render slides they have no right to, and would move an LMS permission
 * decision into a service that knows nothing about decks.
 */
deckRouter.post("/", async (c: Context) => {
  const secret = process.env.PDF_SERVICE_SECRET;
  const provided = c.req.header("x-api-secret");
  if (!secret || provided !== secret) {
    return c.json({ error: "Unauthorized" }, 401);
  }

  const raw = await c.req.json().catch(() => null);
  const parsed = DeckBodySchema.safeParse(raw);
  if (!parsed.success) {
    return c.json({ error: "Neispravan payload", details: parsed.error.flatten() }, 400);
  }

  const body = parsed.data;
  const pdf = generateDeckPdf(body);

  const slug = asciiFilename(body.title).toLowerCase().replace(/[^a-z0-9]+/g, "_").replace(/^_+|_+$/g, "");
  const filename = `prezentacija_${slug || "deck"}.pdf`;

  return new Response(pdf as unknown as BodyInit, {
    headers: {
      "Content-Type":        "application/pdf",
      "Content-Disposition": `attachment; filename="${filename}"`,
    },
  });
});
