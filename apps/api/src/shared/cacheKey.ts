import { CACHE_PREFIX } from "./config";

export function cacheKey(...parts: Array<string | number>): string {
  return `${CACHE_PREFIX}:${parts.join(":")}`;
}
