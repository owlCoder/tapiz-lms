import { PersonalizationService } from "../../../Application/services/personalization/PersonalizationService";
import type { IPersonalizationService } from "../../../Domain/services/personalization/IPersonalizationService";
import type { AppRepositories } from "../repositories";

export interface PersonalizationServices {
  personalizationService: IPersonalizationService;
}

export function buildPersonalizationServices(repositories: AppRepositories): PersonalizationServices {
  return { personalizationService: new PersonalizationService(repositories.personalizationRepo) };
}
