import type { IInvoiceRepository } from "../../../Domain/repositories/billing/IInvoiceRepository";
import type { ILicenseService } from "../../../Domain/services/license/ILicenseService";
import type { Invoice } from "../../../Domain/models/Invoice";
import type { InvoiceActionResultDto } from "../../../Domain/dto/billing/invoiceDtos";
import type { IssueLicenseDto } from "../../../Domain/dto/license/licenseDtos";

export interface InvoiceLicenseOutcome {
  message: string;
  licenseResult: InvoiceActionResultDto["licenseResult"];
}

/** Izvuci čitljivu poruku iz greške (StructuredError ili string). */
function errText(error: unknown): string {
  if (typeof error === "string") return error;
  if (error && typeof error === "object" && "message" in error) return String((error as { message: unknown }).message);
  return "nepoznata greška";
}

/**
 * Integracija sa license lifecycle: plaćena faktura KREIRA (ako ne postoji) i aktivira licencu
 * vezanu za instituciju. Nema viseće licence pre uplate.
 */
export class InvoiceLicenseActivator {
  constructor(
    private readonly invoiceRepo: IInvoiceRepository,
    private readonly licenseService: ILicenseService,
  ) {}

  async applyForPaidInvoice(invoice: Invoice, actorId: number): Promise<InvoiceLicenseOutcome> {
    // Faktura bez veze (boundType/boundId/plan) ne aktivira ništa — to je tih
    // propust koji UI mora da vidi, pa vraćamo "skipped".
    if (!invoice.boundType || !invoice.boundId || !invoice.plan) {
      return { message: "Faktura je označena kao plaćena", licenseResult: "skipped" };
    }

    // 1) licenca: postojeća (obnova) ili nova izdata na osnovu fakture
    let licenseKey: string | null = null;
    if (invoice.licenseId) {
      const existing = await this.licenseService.getLicense(invoice.licenseId);
      if (existing.ok) licenseKey = existing.value.key;
    }
    if (!licenseKey) {
      const issued = await this.licenseService.issueLicense(
        {
          plan: invoice.plan as IssueLicenseDto["plan"],
          durationDays: invoice.durationDays ?? null,
          issuedToEmail: invoice.buyerEmail,
          discountNote: `Faktura ${invoice.number}`,
        },
        actorId,
      );
      if (!issued.ok) {
        return { message: `Faktura plaćena; izdavanje licence nije uspelo: ${errText(issued.error)}`, licenseResult: "failed" };
      }
      licenseKey = issued.value.license.key;
      await this.invoiceRepo.setLicenseId(invoice.id, issued.value.license.id);
    }

    // 2) aktivacija (vezivanje za instituciju)
    const activated = await this.licenseService.activateLicense(
      { key: licenseKey, boundType: invoice.boundType, boundId: invoice.boundId },
      actorId,
    );
    if (!activated.ok) {
      return { message: `Faktura plaćena; aktivacija licence nije uspela: ${errText(activated.error)}`, licenseResult: "failed" };
    }
    return { message: `Faktura plaćena; licenca ${licenseKey} je aktivirana za instituciju`, licenseResult: "applied" };
  }
}
