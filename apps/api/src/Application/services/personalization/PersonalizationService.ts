import type { Personalization, PersonalizationOwner, PersonalizationUpdate } from "../../../Domain/models/Personalization";
import type { IPersonalizationRepository } from "../../../Domain/repositories/personalization/IPersonalizationRepository";
import type { IPersonalizationService } from "../../../Domain/services/personalization/IPersonalizationService";
import type { Result } from "../../../shared/result";

export class PersonalizationService implements IPersonalizationService {
  constructor(private readonly repo: IPersonalizationRepository) {}

  get(owner: PersonalizationOwner): Promise<Result<Personalization>> {
    return this.repo.find(owner);
  }

  update(owner: PersonalizationOwner, update: PersonalizationUpdate): Promise<Result<Personalization>> {
    if (update.pinnedPages === undefined && update.homeLayout === undefined) return this.repo.find(owner);
    // Repeated pins collapse to the first one, so the menu never shows a page twice.
    const pinnedPages = update.pinnedPages && [...new Set(update.pinnedPages)];
    return this.repo.update(owner, { ...update, ...(pinnedPages && { pinnedPages }) });
  }
}
