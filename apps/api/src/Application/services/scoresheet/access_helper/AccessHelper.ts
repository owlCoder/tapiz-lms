import { IAccessHelper } from "../../../../Domain/services/scoresheet/access_helper/IAccessHelper";
import { ISubjectAssistantRepository } from "../../../../Domain/repositories/ISubjectAssistantRepository";

export class AccessHelper implements IAccessHelper {
  constructor(private subjectAssistantRepo: ISubjectAssistantRepository) {}

  async checkAccess(assistantId: number, subjectId: number): Promise<boolean> {
    const result = await this.subjectAssistantRepo.hasAccess(assistantId, subjectId);
    return result.ok && result.value;
  }
}