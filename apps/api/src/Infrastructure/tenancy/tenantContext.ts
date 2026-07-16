import type { JwtPayload } from "../../Domain/types";

/**
 * Phase-0 tenancy seam (see _local/reference/campus-sharding-analysis.md and the
 * "Tenancy" section in apps/api/CLAUDE.md).
 *
 * A TenantContext identifies which university/faculty a request acts for. Today
 * every tenant lives in the single shared database, so the context is carried for
 * scoping/audit purposes only. If a Campus-plan tenant ever gets a physically
 * separate database, `getDb(tenant)` in Infrastructure/db becomes the single
 * switch point — no call site has to change.
 *
 * `null` values mean "no tenant" (super_admin acting ecosystem-wide, public routes).
 */
export interface TenantContext {
  universityId: number | null;
  facultyId: number | null;
}

export const NO_TENANT: TenantContext = Object.freeze({ universityId: null, facultyId: null });

/** Derive the tenant a request acts for from its (already verified) JWT claims. */
export function tenantFromJwt(payload: Pick<JwtPayload, "universityId" | "facultyId">): TenantContext {
  return {
    universityId: payload.universityId ?? null,
    facultyId: payload.facultyId ?? null,
  };
}
