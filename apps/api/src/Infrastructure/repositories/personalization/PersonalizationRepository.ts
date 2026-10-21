import { and, eq } from "drizzle-orm";
import type { Db } from "../../db/index";
import { userPersonalization } from "../../db/schema";
import type { Result } from "../../../shared/result";
import { MessageCode } from "../../../shared/errorCode";
import type { Personalization, PersonalizationOwner, PersonalizationUpdate } from "../../../Domain/models/Personalization";
import type { IPersonalizationRepository } from "../../../Domain/repositories/personalization/IPersonalizationRepository";
import { repoTry } from "../repoTry";

export class PersonalizationRepository implements IPersonalizationRepository {
  constructor(private readonly db: Db) {}

  find(owner: PersonalizationOwner): Promise<Result<Personalization>> {
    return repoTry("PersonalizationRepository.find", MessageCode.INTERNAL_ERROR, () => this.read(owner));
  }

  update(owner: PersonalizationOwner, update: PersonalizationUpdate): Promise<Result<Personalization>> {
    return repoTry("PersonalizationRepository.update", MessageCode.INTERNAL_ERROR, async () => {
      const set = {
        ...(update.pinnedPages !== undefined && { pinnedPages: update.pinnedPages }),
        ...(update.homeLayout !== undefined && { homeLayout: update.homeLayout }),
        updatedAt: new Date(),
      };
      await this.db.insert(userPersonalization)
        .values({ userId: owner.userId, userRole: owner.role, ...set })
        .onDuplicateKeyUpdate({ set });
      return this.read(owner);
    });
  }

  private async read(owner: PersonalizationOwner): Promise<Personalization> {
    const [row] = await this.db
      .select({ pinnedPages: userPersonalization.pinnedPages, homeLayout: userPersonalization.homeLayout })
      .from(userPersonalization)
      .where(and(eq(userPersonalization.userRole, owner.role), eq(userPersonalization.userId, owner.userId)))
      .limit(1);
    return { pinnedPages: row?.pinnedPages ?? null, homeLayout: row?.homeLayout ?? null };
  }
}
