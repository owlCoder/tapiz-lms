import type { Context } from "hono";
import { refusalCode } from "../../../Application/services/storage/storageRefusal";
import { MessageCode, StatusByMessageCode } from "../../../shared/errorCode";
import { structuredError } from "../../../shared/result";
import { sendError } from "../../middleware/errorHandler";

/** An archive that could not be built: a storage limit says so, anything else is `ARCHIVE_FAILED`. */
export function sendArchiveError(c: Context, error: unknown): Response {
  const code = refusalCode(error) ?? MessageCode.ARCHIVE_FAILED;
  return sendError(c, structuredError(code), StatusByMessageCode[code]);
}
