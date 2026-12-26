import { BRAND } from "../../../shared/brand";
import type { AppRepositories } from "../repositories";
import type { ILogger } from "../../../Domain/ports/ILogger";
import type { ILicenseService } from "../../../Domain/services/license/ILicenseService";
import type { IAuditService } from "../../../Domain/services/audit/IAuditService";
import type { IInvoiceService } from "../../../Domain/services/billing/IInvoiceService";
import type { SellerSnapshot } from "../../../Domain/models/Invoice";
import { InvoiceService } from "../../../Application/services/billing/InvoiceService";
import { InvoicePdfClient } from "../../../Application/services/billing/InvoicePdfClient";
import { InvoiceMailClient } from "../../../Application/services/billing/InvoiceMailClient";
import { InvoiceDunningService } from "../../../Application/services/billing/InvoiceDunningService";
import { HttpStorageUsageClient } from "../../storage/HttpStorageUsageClient";

/** Podaci prodavca (jedan pravni subjekt) iz env-a; snapshot-uju se na svaku fakturu. */
function sellerFromEnv(): SellerSnapshot {
  return {
    name: process.env.BILLING_SELLER_NAME ?? BRAND.company,
    legalName: process.env.BILLING_SELLER_LEGAL_NAME ?? BRAND.company,
    address: process.env.BILLING_SELLER_ADDRESS ?? "",
    city: process.env.BILLING_SELLER_CITY ?? "",
    country: process.env.BILLING_SELLER_COUNTRY ?? "Serbia",
    pib: process.env.BILLING_SELLER_PIB ?? "",
    vatId: process.env.BILLING_SELLER_VAT_ID ?? null,
    registrationNo: process.env.BILLING_SELLER_REGISTRATION_NO ?? null,
    email: process.env.BILLING_SELLER_EMAIL ?? null,
    bankAccount: process.env.BILLING_SELLER_BANK_ACCOUNT ?? "",
    paymentModel: process.env.BILLING_SELLER_PAYMENT_MODEL ?? null,
  };
}

export function buildBillingServices(
  r: AppRepositories,
  logger: ILogger,
  licenseService: ILicenseService,
  auditService: IAuditService,
): { invoiceService: IInvoiceService; invoiceDunningService: InvoiceDunningService } {
  const pdfClient = new InvoicePdfClient({
    baseUrl: process.env.PDF_SERVICE_URL ?? "",
    secret: process.env.PDF_SERVICE_SECRET ?? "",
  });
  const mailClient = new InvoiceMailClient({
    baseUrl: process.env.MAIL_SERVICE_URL ?? "",
    secret: process.env.MAIL_SERVICE_SECRET ?? "",
  });
  const storageUsageClient = new HttpStorageUsageClient({
    baseUrl: process.env.STORAGE_SERVICE_URL ?? "",
    secret: process.env.STORAGE_SERVICE_SECRET ?? "",
  });
  const invoiceService = new InvoiceService(
    r.invoiceRepo,
    licenseService,
    pdfClient,
    mailClient,
    sellerFromEnv(),
    auditService,
    r.licenseRepo,
    r.planDefinitionRepo,
    r.facultyRepo,
    r.universityRepo,
    r.studentRepo,
    storageUsageClient,
    r.usageSnapshotRepo,
  );
  const invoiceDunningService = new InvoiceDunningService(r.invoiceRepo, logger, mailClient);
  return { invoiceService, invoiceDunningService };
}
