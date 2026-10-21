import type { Personalization, PersonalizationOwner, PersonalizationUpdate } from "../../models/Personalization";
import type { Result } from "../../../shared/result";

export interface IPersonalizationRepository {
  find(owner: PersonalizationOwner): Promise<Result<Personalization>>;
  update(owner: PersonalizationOwner, update: PersonalizationUpdate): Promise<Result<Personalization>>;
}
