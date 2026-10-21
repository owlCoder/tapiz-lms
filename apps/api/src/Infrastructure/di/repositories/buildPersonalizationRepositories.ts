import type { Db } from "../../db/index";
import { PersonalizationRepository } from "../../repositories/personalization/PersonalizationRepository";
import type { IPersonalizationRepository } from "../../../Domain/repositories/personalization/IPersonalizationRepository";

export interface PersonalizationRepositories {
  personalizationRepo: IPersonalizationRepository;
}

export function buildPersonalizationRepositories(repoDb: (name: string) => Db): PersonalizationRepositories {
  return { personalizationRepo: new PersonalizationRepository(repoDb("PersonalizationRepository")) };
}
