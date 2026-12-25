/**
 * Money helper — sav novac je u MINOR jedinicama (para; 100 para = 1 RSD) kao integer.
 * Aritmetika je isključivo nad integerima; float se koristi SAMO pri formatiranju.
 * Faktura nosi milionske cifre — greška u zaokruživanju je pravni/poreski problem,
 * ne bug. Zato: jedan izvor istine za obračun + verifikacija osnovica+PDV===ukupno.
 */

export interface MoneyLineInput {
  quantity: number;
  unitPriceMinor: number;
}

export interface InvoiceTotals {
  subtotalMinor: number;
  vatMinor: number;
  totalMinor: number;
}

/** round-half-up za nenegativne; za negativne (knjižno odobrenje) simetrično. */
function roundHalfUp(value: number): number {
  return value < 0 ? -Math.round(-value) : Math.round(value);
}

/** Osnovica stavke = količina × jedinična cena (sve integer). */
export function computeLineSubtotalMinor(input: MoneyLineInput): number {
  return input.quantity * input.unitPriceMinor;
}

/**
 * Ukupni iznosi fakture. PDV se računa JEDNOM na zbir osnovica (RS praksa),
 * ne po stavci — izbegava penny-drift. `vatRateBps` je u baznim poenima (2000 = 20%).
 */
export function computeInvoiceTotals(lineSubtotalsMinor: number[], vatRateBps: number): InvoiceTotals {
  const subtotalMinor = lineSubtotalsMinor.reduce((sum, n) => sum + n, 0);
  const vatMinor = roundHalfUp((subtotalMinor * vatRateBps) / 10000);
  return { subtotalMinor, vatMinor, totalMinor: subtotalMinor + vatMinor };
}

/** Po-stavci PDV iznos (samo za prikaz u PDF tabeli — ne ulazi u ukupan obračun). */
export function lineVatMinor(lineSubtotalMinor: number, vatRateBps: number): number {
  return roundHalfUp((lineSubtotalMinor * vatRateBps) / 10000);
}

/** Gate: izdavanje sme samo ako su iznosi konzistentni. */
export function totalsAreConsistent(t: InvoiceTotals): boolean {
  return t.subtotalMinor + t.vatMinor === t.totalMinor;
}

/** Negacija svih iznosa za knjižno odobrenje (storno). */
export function negateTotals(t: InvoiceTotals): InvoiceTotals {
  return { subtotalMinor: -t.subtotalMinor, vatMinor: -t.vatMinor, totalMinor: -t.totalMinor };
}
