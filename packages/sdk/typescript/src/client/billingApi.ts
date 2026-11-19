import { BillingApi } from "../generated/api/billing-api";
import apiClient from "./apiClient";

// Keep each generated client in its own module so lazy routes do not share all APIs.
export const billingApi = /* @__PURE__ */ new BillingApi(undefined, "", apiClient);
