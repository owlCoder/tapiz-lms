import { SubjectTemplateService } from "../../../Application/services/subject/SubjectTemplateService";
import type { ISubjectService } from "../../../Domain/services/subject/ISubjectService";
import type { ISubjectTemplateRepository } from "../../../Domain/repositories/subject/ISubjectTemplateRepository";
import type { AppServices } from "../services";

/** Kept separate because the template flow composes subject authorization with bulk content copy. */
export function buildSubjectTemplateServices(
  subjectService: ISubjectService,
  templateRepository: ISubjectTemplateRepository,
): Pick<AppServices, "subjectTemplateService"> {
  return { subjectTemplateService: new SubjectTemplateService(subjectService, templateRepository) };
}
