import type { IIntegrationService } from "../../../Domain/services/integration/IIntegrationService";
import type { IIntegrationRepository, IntegrationScope } from "../../../Domain/repositories/integration/IIntegrationRepository";
import type { IntegrationGradeDto } from "../../../Domain/dto/integration/IntegrationGradeDto";
import type { Student } from "../../../Domain/models/Student";
import type { IntegrationHealthComponent } from "../../../Domain/ports/IIntegrationHealthProbe";
import type {
  IntegrationCatalogDto,
  IntegrationCatalogKind,
  IntegrationCatalogProvider,
  IntegrationConfigurationState,
} from "../../../Domain/dto/integration/IntegrationCatalogDto";
import { ErrCodeFrom, Ok, type Result } from "../../../shared/result";
import { MessageCode } from "../../../shared/errorCode";
import type { IntegrationHealthService } from "../system/IntegrationHealthService";

const CATALOG_PROVIDERS: ReadonlyArray<{
  provider: IntegrationCatalogProvider;
  kind: IntegrationCatalogKind;
  component: keyof IntegrationHealthSnapshotComponents;
  capabilityKeys: readonly string[];
  scopes: readonly string[];
}> = [
  { provider: "email", kind: "external_provider", component: "email", capabilityKeys: ["email.delivery"], scopes: ["mail:send"] },
  { provider: "storage", kind: "external_provider", component: "storage", capabilityKeys: ["storage.files"], scopes: ["files:read", "files:write"] },
  { provider: "pdf", kind: "external_provider", component: "pdf", capabilityKeys: ["exports.pdf"], scopes: ["documents:export"] },
  { provider: "excel", kind: "external_provider", component: "excel", capabilityKeys: ["exports.spreadsheets"], scopes: ["grades:export"] },
  { provider: "calendar", kind: "built_in_export", component: "calendar", capabilityKeys: ["exports.calendar"], scopes: ["calendar:export"] },
];

type IntegrationHealthSnapshotComponents = Awaited<ReturnType<IntegrationHealthService["getSnapshot"]>>["components"];

function connectionState(component: IntegrationHealthComponent, kind: IntegrationCatalogKind) {
  if (kind === "built_in_export") return "not_applicable" as const;
  if (component.detailCode === "not_configured") return "not_configured" as const;
  if (component.status === "operational") return "connected" as const;
  if (component.status === "degraded") return "degraded" as const;
  if (component.status === "unavailable") return "disconnected" as const;
  return "unknown" as const;
}

function configurationState(component: IntegrationHealthComponent, kind: IntegrationCatalogKind): IntegrationConfigurationState {
  if (kind === "built_in_export") return "not_applicable";
  if (component.detailCode === "not_configured") return "not_configured";
  if (component.status === "unknown") return "unknown";
  return "configured";
}

export class IntegrationService implements IIntegrationService {
  constructor(
    private readonly repo: IIntegrationRepository,
    private readonly health?: IntegrationHealthService,
  ) {}

  getGrades(scope: IntegrationScope, subjectId: number, studentId?: number): Promise<Result<IntegrationGradeDto[]>> {
    return this.repo.getGrades(scope, subjectId, studentId);
  }

  getStudents(scope: IntegrationScope, subjectId: number): Promise<Result<Student[]>> {
    return this.repo.getStudents(scope, subjectId);
  }

  async getCatalog(): Promise<Result<IntegrationCatalogDto>> {
    if (!this.health) return ErrCodeFrom(MessageCode.SERVICE_NOT_CONFIGURED, new Error("integration health service is not wired"));

    try {
      const snapshot = await this.health.getSnapshot();
      return Ok({
        checkedAt: snapshot.checkedAt,
        providers: CATALOG_PROVIDERS.map(({ provider, kind, component, capabilityKeys, scopes }) => {
          const health = snapshot.components[component];
          return {
            provider,
            kind,
            capabilityKeys: [...capabilityKeys],
            scopes: [...scopes],
            configurationState: configurationState(health, kind),
            connectionState: connectionState(health, kind),
            healthStatus: health.status,
            lastCheckedAt: snapshot.checkedAt,
            lastErrorCode: health.status === "operational" ? null : health.detailCode,
          };
        }),
      });
    } catch (error) {
      return ErrCodeFrom(MessageCode.INTERNAL_ERROR, error);
    }
  }
}
