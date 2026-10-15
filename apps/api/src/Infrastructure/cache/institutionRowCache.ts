import type { Faculty } from "../../Domain/models/Faculty";
import type { University } from "../../Domain/models/University";
import type { IFacultyRepository } from "../../Domain/repositories/institution/IFacultyRepository";
import type { IUniversityRepository } from "../../Domain/repositories/institution/IUniversityRepository";
import { cacheKey } from "../../shared/cacheKey";
import { cacheWithFallback } from "./cacheWithFallback"
import { invalidateMany } from "./cacheHelper";

/**
 * Short-lived cache for the faculty/university rows read on every sign-in and token refresh.
 *
 * Every student of a faculty reads the same two rows, so at the start of a semester hundreds of
 * logins were spending two Postgres round-trips each on identical data. 60s keeps a rename or
 * logo change visible within a minute even if a write path forgets to invalidate; the repository
 * update/delete methods invalidate explicitly, so in practice changes show up immediately.
 *
 * Lookup failures resolve to null, matching how both callers already treated a failed lookup.
 */
const INSTITUTION_TTL_S = 60;

const DATE_FIELDS = new Set(["licenseExpiresAt", "licenseUpdatedAt", "createdAt"]);
const reviveDates = (key: string, value: unknown) =>
  DATE_FIELDS.has(key) && typeof value === "string" ? new Date(value) : value;

class LookupFailed extends Error {}

async function cachedRow<T>(key: string, load: () => Promise<{ ok: true; value: T | null } | { ok: false }>): Promise<T | null> {
  try {
    return await cacheWithFallback<T | null>({
      key,
      ttlSeconds: INSTITUTION_TTL_S,
      fetch: async () => {
        const result = await load();
        // Never cache a failed lookup as "not found".
        if (!result.ok) throw new LookupFailed();
        return result.value;
      },
      deserialize: (raw) => JSON.parse(raw, reviveDates) as T | null,
    });
  } catch (e) {
    if (e instanceof LookupFailed) return null;
    throw e;
  }
}

const facultyKey = (id: number) => cacheKey("institution", "faculty", id);
const universityKey = (id: number) => cacheKey("institution", "university", id);

export function findFacultyCached(repo: IFacultyRepository, id: number): Promise<Faculty | null> {
  return cachedRow(facultyKey(id), () => repo.findById(id));
}

export function findUniversityCached(repo: IUniversityRepository, id: number): Promise<University | null> {
  return cachedRow(universityKey(id), () => repo.findById(id));
}

export function invalidateFacultyRow(id: number): Promise<void> {
  return invalidateMany([facultyKey(id)]);
}

export function invalidateUniversityRow(id: number): Promise<void> {
  return invalidateMany([universityKey(id)]);
}
