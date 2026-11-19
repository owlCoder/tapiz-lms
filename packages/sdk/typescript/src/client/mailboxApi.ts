import { MailboxApi } from "../generated/api/mailbox-api";
import apiClient from "./apiClient";

// Keep each generated client in its own module so lazy routes do not share all APIs.
export const mailboxApi = /* @__PURE__ */ new MailboxApi(undefined, "", apiClient);
