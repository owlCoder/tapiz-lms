export const API_CONTRACT_STATUSES = ["current", "deprecated", "sunset"] as const;
export type ApiContractStatus = (typeof API_CONTRACT_STATUSES)[number];

export const API_CHANGE_TYPES = ["added", "changed", "removed", "deprecated"] as const;
export type ApiChangeType = (typeof API_CHANGE_TYPES)[number];

export class ApiContractVersion {
  id!: number;
  slug!: string;
  version!: string;
  status!: ApiContractStatus;
  releaseAt!: Date;
  deprecationAt!: Date | null;
  sunsetAt!: Date | null;
  migrationUrl!: string | null;
  notes!: string | null;
  createdBy!: number;
  updatedBy!: number;
  createdAt!: Date;
  updatedAt!: Date;
}

export interface ApiContractChange {
  id: number;
  versionId: number;
  path: string;
  field: string | null;
  changeType: ApiChangeType;
  breaking: boolean;
  summary: string;
  migrationNotes: string | null;
  createdAt: Date;
}

export interface ApiChangeSubscription {
  id: number;
  apiKeyId: number;
  apiKeyName: string;
  keyPrefix: string;
  channel: "in_app" | "email";
  active: boolean;
  createdAt: Date;
  updatedAt: Date;
}
