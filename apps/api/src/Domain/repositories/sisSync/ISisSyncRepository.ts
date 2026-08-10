import type { Result } from "../../../shared/result";
import type { SisConnector, SisExternalMapping, SisSyncConflict, SisSyncItem, SisSyncRun } from "../../models/SisSync";

export interface SisConnectorInput {
  facultyId: number;
  name: string;
  provider: "csv" | "generic_rest";
  baseUrl?: string | null;
  endpointPath?: string;
  fieldMapping?: Record<string, string>;
  schedule?: string | null;
  credentialsCiphertext?: string | null;
  createdBy: number;
}

export interface SisConnectorPatch {
  name?: string;
  provider?: "csv" | "generic_rest";
  baseUrl?: string | null;
  endpointPath?: string;
  fieldMapping?: Record<string, string>;
  schedule?: string | null;
  credentialsCiphertext?: string | null;
  isActive?: boolean;
}

export interface ISisSyncRepository {
  listConnectors(facultyId: number): Promise<Result<SisConnector[]>>;
  getConnector(id: number, facultyId: number): Promise<Result<SisConnector | null>>;
  createConnector(input: SisConnectorInput): Promise<Result<SisConnector>>;
  updateConnector(id: number, facultyId: number, patch: SisConnectorPatch): Promise<Result<SisConnector | null>>;
  deleteConnector(id: number, facultyId: number): Promise<Result<boolean>>;
  markTested(id: number, facultyId: number, error: string | null): Promise<Result<void>>;
  markRun(id: number, facultyId: number, cursor: string | null, error: string | null): Promise<Result<void>>;

  listMappings(connectorId: number): Promise<Result<SisExternalMapping[]>>;
  upsertMapping(connectorId: number, entityType: "student" | "subject", externalId: string, localId: number): Promise<Result<SisExternalMapping>>;
  findMapping(connectorId: number, entityType: "student" | "subject", externalId: string): Promise<Result<SisExternalMapping | null>>;
  touchMapping(id: number): Promise<Result<void>>;

  createRun(input: { connectorId: number; triggeredBy: number | null; mode: "preview" | "apply"; cursorBefore: string | null }): Promise<Result<SisSyncRun>>;
  updateRun(id: number, patch: Partial<Pick<SisSyncRun, "status" | "cursorAfter" | "counts" | "startedAt" | "completedAt" | "error">>): Promise<Result<SisSyncRun | null>>;
  listRuns(connectorId: number, limit: number): Promise<Result<SisSyncRun[]>>;
  getRun(id: number, connectorId: number): Promise<Result<SisSyncRun | null>>;
  insertItems(items: Array<Omit<SisSyncItem, "id" | "createdAt">>): Promise<Result<SisSyncItem[]>>;
  listItems(runId: number): Promise<Result<SisSyncItem[]>>;
  createConflict(input: Omit<SisSyncConflict, "id" | "createdAt" | "status" | "resolvedBy" | "resolvedAt">): Promise<Result<SisSyncConflict>>;
  listConflicts(connectorId: number, status?: "open" | "resolved" | "ignored"): Promise<Result<SisSyncConflict[]>>;
  resolveConflict(id: number, connectorId: number, status: "resolved" | "ignored", actorId: number): Promise<Result<SisSyncConflict | null>>;
}

// Backwards-compatible alias for internal consumers that used the concrete-style name.
export type SisSyncRepository = ISisSyncRepository;
