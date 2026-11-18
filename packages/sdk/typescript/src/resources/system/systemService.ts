// Public system readiness and dependency health checks.
import { systemApi } from "../../client/generatedApi";
import type {
  HealthStatus200Response,
  HealthStatus200ResponseComponentsApi,
  HealthStatus200ResponseComponentsApiCheckModeEnum,
  HealthStatus200ResponseComponentsApiDetailCodeEnum,
  HealthStatus200ResponseComponentsApiStatusEnum,
  HealthStatus200ResponseOverallEnum,
} from "../../generated/model";

export type SystemHealthStatus = HealthStatus200ResponseOverallEnum;
export type SystemHealthComponentStatus = HealthStatus200ResponseComponentsApiStatusEnum;
export type SystemHealthCheckMode = HealthStatus200ResponseComponentsApiCheckModeEnum;
export type SystemHealthDetailCode = HealthStatus200ResponseComponentsApiDetailCodeEnum;
export type SystemHealthComponent = HealthStatus200ResponseComponentsApi;
export type SystemHealthStatusData = HealthStatus200Response;

/**
 * Delegates to the generated `SystemApi` client (`client/generatedApi.ts`), wired onto the
 * same `apiClient` singleton as `auth`/`institution`/`news` — bearer auth and baseURL are
 * already handled by `apiClient`'s interceptors, so callers don't need to read the token
 * from storage or set headers manually.
 */
export const systemService = {
  getHealthReady: () => systemApi.healthReady(),
  getHealthStatus: () => systemApi.healthStatus(),
};
