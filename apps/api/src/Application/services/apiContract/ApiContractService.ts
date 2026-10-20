import type { IApiContractRepository } from "../../../Domain/repositories/apiContract/IApiContractRepository";
import type { IApiContractService } from "../../../Domain/services/apiContract/IApiContractService";
import type { Result } from "../../../shared/result";
import { Ok } from "../../../shared/result";
import type { ApiContractChange, ApiContractVersion } from "../../../Domain/models/ApiContractVersion";

export class ApiContractService implements IApiContractService {
  constructor(private readonly repo: IApiContractRepository) {}

  async changelog(): Promise<Result<Array<ApiContractVersion & { changes: ApiContractChange[] }>>> {
    const versions = await this.repo.listVersions();
    if (!versions.ok) return versions;
    const visible: Array<ApiContractVersion & { changes: ApiContractChange[] }> = [];
    for (const version of versions.value) {
      const changes = await this.repo.listChanges(version.id);
      if (!changes.ok) return changes;
      visible.push({ ...version, changes: changes.value });
    }
    return Ok(visible);
  }
}
