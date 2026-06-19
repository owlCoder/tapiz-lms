import { z } from "zod";

// Sav novac stiže kao INTEGER minor jedinice (para). PDF servis SAMO formatira —
// nikad ne računa iznose (izvor istine je rest-api billing servis).
const minor = z.number().int();

const sellerSchema = z.object({
  name: z.string(),
  legalName: z.string(),
  address: z.string(),
  city: z.string(),
  country: z.string(),
  pib: z.string(),
  vatId: z.string().nullable().optional(),
  registrationNo: z.string().nullable().optional(),
  email: z.string().nullable().optional(),
  bankAccount: z.string(),
  paymentModel: z.string().nullable().optional(),
});

const buyerSchema = z.object({
  name: z.string().nullable().optional(),
  legalName: z.string().nullable().optional(),
  address: z.string().nullable().optional(),
  city: z.string().nullable().optional(),
  country: z.string().nullable().optional(),
  pib: z.string().nullable().optional(),
  vatId: z.string().nullable().optional(),
  registrationNo: z.string().nullable().optional(),
  email: z.string().nullable().optional(),
});

const lineSchema = z.object({
  description: z.string(),
  quantity: z.number().int(),
  unitPriceMinor: minor,
  lineSubtotalMinor: minor,
  vatRateBps: z.number().int(),
  lineVatMinor: minor,
  lineTotalMinor: minor,
});

export const InvoiceBodySchema = z.object({
  // Tip dokumenta vodi naslov: predračun (avans), konačan račun, knjižno odobrenje.
  docType: z.enum(["avans", "final", "credit"]).default("final"),
  // IPS QR (base64 PNG data URL) — samo na konačnom računu; PDF servis ga samo crta.
  qrImage: z.string().nullable().optional(),
  seller: sellerSchema,
  buyer: buyerSchema,
  number: z.string().nullable(),
  issueDate: z.string().nullable(),
  supplyDate: z.string().nullable(),
  dueDate: z.string().nullable(),
  currency: z.string(),
  lines: z.array(lineSchema).min(1),
  totals: z.object({
    subtotalMinor: minor,
    vatRateBps: z.number().int(),
    vatMinor: minor,
    totalMinor: minor,
  }),
  notes: z.string().nullable().optional(),
  isCreditNote: z.boolean().optional(),
});

export type InvoiceBody = z.infer<typeof InvoiceBodySchema>;
