/**
 * NBS IPS QR — string za "instant plaćanje" QR kod (Srbija). m-banking aplikacije
 * ga skeniraju i predlože nalog za prenos. Format je tag-baziran: `K:V|K:V|...`.
 * Spec: NBS IPS QR (https://ips.nbs.rs). Generiše se SAMO na konačnoj (plaćenoj) fakturi.
 */
import type { Invoice, SellerSnapshot } from "../Domain/models/Invoice";

/** Račun u 18 cifara bez crtica/razmaka (npr. "***REMOVED***" → "160000000000000000"). */
function accountDigits(bankAccount: string): string {
  return bankAccount.replace(/\D/g, "").slice(0, 18);
}

/** Iznos iz minor jedinica → "RSD<major>,<minor>" sa zarezom (npr. 300000 → "RSD3000,00"). */
function ipsAmount(totalMinor: number): string {
  const abs = Math.abs(totalMinor);
  const major = Math.floor(abs / 100);
  const frac = String(abs % 100).padStart(2, "0");
  return `RSD${major},${frac}`;
}

/**
 * Poziv na broj = model + referenca. Referenca je broj fakture bez crtica
 * (predvidljivo, izbegava dupliranje modela ako korisnik upiše slobodan paymentRef).
 */
function ipsReference(invoice: Invoice, seller: SellerSnapshot): string | null {
  const ref = (invoice.number ?? String(invoice.id)).replace(/\D/g, "");
  if (!ref) return null;
  const model = (seller.paymentModel ?? "97").replace(/\D/g, "") || "97";
  return `${model}${ref}`;
}

/**
 * Sastavi IPS QR string iz fakture + snapshot-a prodavca.
 * Prazna/nedostajuća polja se izostavljaju (tag se ne emituje).
 */
export function buildIpsQrString(invoice: Invoice, seller: SellerSnapshot): string {
  const fields: Array<[string, string]> = [
    ["K", "PR"],
    ["V", "01"],
    ["C", "1"],
    ["R", accountDigits(seller.bankAccount)],
    ["N", seller.legalName],
    ["I", ipsAmount(invoice.totalMinor)],
    ["SF", "221"], // šifra plaćanja: promet roba/usluga između pravnih lica
    ["S", `Licenca Tapiz, faktura ${invoice.number ?? invoice.id}`],
  ];
  const ro = ipsReference(invoice, seller);
  if (ro) fields.push(["RO", ro]);

  return fields
    .filter(([, v]) => v && v.trim().length > 0)
    .map(([k, v]) => `${k}:${v}`)
    .join("|");
}
