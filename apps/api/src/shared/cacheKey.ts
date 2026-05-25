import { CACHE_PREFIX } from "@shared/config";

export function cacheKey(...parts: Array<string | number>): string {
  return `${CACHE_PREFIX}:${parts.join(":")}`;
}
