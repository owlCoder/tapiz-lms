import * as crypto from "crypto";

export function generateCode(): string {
  return crypto.randomInt(100000, 1000000).toString();
}
