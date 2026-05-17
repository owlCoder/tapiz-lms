import { randomBytes } from "crypto";

export function token(): string {
  return randomBytes(32).toString("hex");
}
