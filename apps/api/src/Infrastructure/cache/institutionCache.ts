import { getValkeyClient } from "./valkeyClient";
import { invalidatePattern } from "./cacheHelper";
import type { University } from "../../Domain/models/University";
import type { Faculty } from "../../Domain/models/Faculty";

// Institutions change on the order of months (new university/faculty onboarding), so a long TTL
// is appropriate — same rationale as planCache.ts. Explicit invalidation on every admin write
// keeps data fresh without a short-TTL round-trip tax on every read.
const INSTITUTION_TTL_SECONDS = 86_400; // 24h
const UNIVERSITIES_KEY = "institutions:universities";
const facultiesKey = (universityId: number) => `institutions:faculties:${universityId}`;

// Best-effort warm-instance memo in front of the Valkey read, mirroring planCache.ts: institution
// listing is read from LicenseService/StorageQuotaAlertService/StorageSettingsService in addition
// to InstitutionService itself, so shaving the Valkey round-trip matters under concurrent load.
// Correctness never depends on this memo — a write invalidates Valkey immediately, but a warm
// instance holding a stale memo can serve it for up to 60s, acceptable given the low change rate.
const MEMO_TTL_MS = 60_000;
let universitiesMemo: { value: University[]; expiresAt: number } | null = null;
const facultiesMemo = new Map<number, { value: Faculty[]; expiresAt: number }>();

export async function setUniversitiesCache(universities: University[]): Promise<void> {
  universitiesMemo = { value: universities, expiresAt: Date.now() + MEMO_TTL_MS };
  try {
    await getValkeyClient().setex(UNIVERSITIES_KEY, INSTITUTION_TTL_SECONDS, JSON.stringify(universities));
  } catch { /* cache is best effort */ }
}

export async function getUniversitiesCache(): Promise<University[] | null> {
  if (universitiesMemo && universitiesMemo.expiresAt > Date.now()) return universitiesMemo.value;
  try {
    const raw = await getValkeyClient().get(UNIVERSITIES_KEY);
    if (!raw) return null;
    const universities = JSON.parse(raw) as University[];
    universitiesMemo = { value: universities, expiresAt: Date.now() + MEMO_TTL_MS };
    return universities;
  } catch { return null; }
}

export async function invalidateUniversitiesCache(): Promise<void> {
  universitiesMemo = null;
  try {
    await getValkeyClient().del(UNIVERSITIES_KEY);
  } catch { /* non-fatal */ }
}

export async function setFacultiesCache(universityId: number, faculties: Faculty[]): Promise<void> {
  facultiesMemo.set(universityId, { value: faculties, expiresAt: Date.now() + MEMO_TTL_MS });
  try {
    await getValkeyClient().setex(facultiesKey(universityId), INSTITUTION_TTL_SECONDS, JSON.stringify(faculties));
  } catch { /* cache is best effort */ }
}

export async function getFacultiesCache(universityId: number): Promise<Faculty[] | null> {
  const memo = facultiesMemo.get(universityId);
  if (memo && memo.expiresAt > Date.now()) return memo.value;
  try {
    const raw = await getValkeyClient().get(facultiesKey(universityId));
    if (!raw) return null;
    const faculties = JSON.parse(raw) as Faculty[];
    facultiesMemo.set(universityId, { value: faculties, expiresAt: Date.now() + MEMO_TTL_MS });
    return faculties;
  } catch { return null; }
}

/** Invalidate one university's faculty list, or all of them when a faculty's parent isn't known at the call site (e.g. deleteFaculty by id only). Admin-path only — the wildcard branch is a SCAN, never call it from a hot path. */
export async function invalidateFacultiesCache(universityId?: number): Promise<void> {
  if (universityId !== undefined) {
    facultiesMemo.delete(universityId);
    try {
      await getValkeyClient().del(facultiesKey(universityId));
    } catch { /* non-fatal */ }
    return;
  }
  facultiesMemo.clear();
  await invalidatePattern("institutions:faculties:*");
}

/** Test seam: reset the warm-instance memos. Mirrors planCache.ts's __resetPlanDefinitionsMemoForTests. Not used by production code. */
export function __resetInstitutionCacheMemoForTests(): void {
  universitiesMemo = null;
  facultiesMemo.clear();
}
