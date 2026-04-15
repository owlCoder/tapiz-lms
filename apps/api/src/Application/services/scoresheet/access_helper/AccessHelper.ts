import { IAccessHelper } from "../../../../Domain/services/scoresheet/access_helper/IAccessHelper";
import { ISubjectAssistantBaseRepository } from "../../../../Domain/repositories/subject_assistant/ISubjectAssistantBaseRepository";

export class AccessHelper implements IAccessHelper {
  constructor(private subjectAssistantRepo: ISubjectAssistantBaseRepository) {}

  async checkAccess(assistantId: number, subjectId: number): Promise<boolean> {
    const result = await this.subjectAssistantRepo.hasAccess(assistantId, subjectId);
    return result.ok && result.value;
  }
}