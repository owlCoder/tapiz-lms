import apiClient from "../../client/apiClient";

export type ApiContractStatus = "current" | "deprecated" | "sunset";
export type ApiChangeType = "added" | "changed" | "removed" | "deprecated";
export interface ApiContractChange { id: number; versionId: number; path: string; field: string | null; changeType: ApiChangeType; breaking: boolean; summary: string; migrationNotes: string | null; createdAt: string; }
export interface ApiContractVersion { id: number; slug: string; version: string; status: ApiContractStatus; releaseAt: string; deprecationAt: string | null; sunsetAt: string | null; migrationUrl: string | null; notes: string | null; createdAt: string; updatedAt: string; changes?: ApiContractChange[]; }
export interface ApiChangeSubscription { id: number; apiKeyId: number; apiKeyName: string; keyPrefix: string; channel: "in_app" | "email"; active: boolean; createdAt: string; updatedAt: string; }
export interface ApiContractVersionInput { slug: string; version: string; status: ApiContractStatus; releaseAt: string; deprecationAt?: string | null; sunsetAt?: string | null; migrationUrl?: string | null; notes?: string | null; }
export interface ApiContractVersionPatch { status?: ApiContractStatus; releaseAt?: string; deprecationAt?: string | null; sunsetAt?: string | null; migrationUrl?: string | null; notes?: string | null; }
export interface ApiContractChangeInput { path: string; field?: string | null; changeType: ApiChangeType; breaking: boolean; summary: string; migrationNotes?: string | null; }
export interface ApiChangeSubscriptionInput { apiKeyId: number; channel: "in_app" | "email"; active: boolean; }
export interface ApiContractScope { universityId?: number; facultyId?: number; }

function query(scope?: ApiContractScope) { return scope ? { params: scope } : undefined; }
export const apiLifecycleService = {
  listVersions: () => apiClient.get<ApiContractVersion[]>("/api-contract-versions").then((r) => r.data),
  getVersion: (id: number) => apiClient.get<ApiContractVersion & { changes: ApiContractChange[] }>(`/api-contract-versions/${id}`).then((r) => r.data),
  createVersion: (input: ApiContractVersionInput) => apiClient.post<ApiContractVersion>("/api-contract-versions", input).then((r) => r.data),
  updateVersion: (id: number, input: ApiContractVersionPatch) => apiClient.patch<ApiContractVersion>(`/api-contract-versions/${id}`, input).then((r) => r.data),
  addChange: (id: number, input: ApiContractChangeInput) => apiClient.post<ApiContractChange>(`/api-contract-versions/${id}/changes`, input).then((r) => r.data),
  listChanges: (id: number) => apiClient.get<ApiContractChange[]>(`/api-contract-versions/${id}/changes`).then((r) => r.data),
  changelog: () => apiClient.get<ApiContractVersion[]>("/integrations/v1/meta/changelog").then((r) => r.data),
  listSubscriptions: (scope: ApiContractScope) => apiClient.get<ApiChangeSubscription[]>("/api-key-subscriptions", query(scope)).then((r) => r.data),
  upsertSubscription: (scope: ApiContractScope, input: ApiChangeSubscriptionInput) => apiClient.put<ApiChangeSubscription>("/api-key-subscriptions", input, query(scope)).then((r) => r.data),
};
