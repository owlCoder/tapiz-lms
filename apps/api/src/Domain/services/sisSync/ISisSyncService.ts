import type { Result } from "../../../shared/result";
import type { SisConnector, SisExternalMapping, SisSyncConflict, SisSyncItem, SisSyncRun } from "../../models/SisSync";

export interface SisUserScope { role: string; facultyId: number | null; universityId: number | null; }
export interface SisConnectorInput {
  facultyId?: number;
  name: string;
  provider: "csv" | "generic_rest";
  baseUrl?: string | null;
  endpointPath?: string;
  fieldMapping?: Record<string, string>;
  schedule?: string | null;
  credentials?: Record<string, string> | null;
}
export interface SisConnectorPatch extends Partial<Omit<SisConnectorInput, "credentials" | "facultyId">> {
  credentials?: Record<string, string> | null;
  isActive?: boolean;
}
export interface SisSyncRequest { csv?: string; since?: string | null; }
export interface SisPreview {
  connectorId: number;
  cursorAfter: string | null;
  counts: Record<string, number>;
  items: Array<{ entityType: "student" | "enrollment"; externalId: string; action: string; details: Record<string, unknown>; error?: string }>;
}
export interface SisRunDetails { run: SisSyncRun; items: SisSyncItem[]; }

export interface ISisSyncService {
  listConnectors(scope: SisUserScope): Promise<Result<SisConnector[]>>;
  getConnector(scope: SisUserScope, id: number): Promise<Result<SisConnector>>;
  createConnector(actorId: number, scope: SisUserScope, input: SisConnectorInput): Promise<Result<SisConnector>>;
  updateConnector(actorId: number, scope: SisUserScope, id: number, patch: SisConnectorPatch): Promise<Result<SisConnector>>;
  deleteConnector(scope: SisUserScope, id: number): Promise<Result<void>>;
  testConnection(scope: SisUserScope, id: number, request?: SisSyncRequest): Promise<Result<{ ok: true; studentCount: number; cursor: string | null }>>;
  preview(scope: SisUserScope, id: number, request: SisSyncRequest): Promise<Result<SisPreview>>;
  run(actorId: number, scope: SisUserScope, id: number, request: SisSyncRequest): Promise<Result<SisRunDetails>>;
  listMappings(scope: SisUserScope, id: number): Promise<Result<SisExternalMapping[]>>;
  upsertMapping(scope: SisUserScope, id: number, input: { entityType: "student" | "subject"; externalId: string; localId: number }): Promise<Result<SisExternalMapping>>;
  listRuns(scope: SisUserScope, id: number): Promise<Result<SisSyncRun[]>>;
  getRun(scope: SisUserScope, id: number, runId: number): Promise<Result<SisRunDetails>>;
  listConflicts(scope: SisUserScope, id: number, status?: "open" | "resolved" | "ignored"): Promise<Result<SisSyncConflict[]>>;
  resolveConflict(actorId: number, scope: SisUserScope, id: number, conflictId: number, status: "resolved" | "ignored"): Promise<Result<SisSyncConflict>>;
}
