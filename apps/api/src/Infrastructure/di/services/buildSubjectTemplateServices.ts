import { SubjectTemplateService } from "../../../Application/services/subject/SubjectTemplateService";
import type { ISubjectService } from "../../../Domain/services/subject/ISubjectService";
import type { IScoreSheetService } from "../../../Domain/services/scoresheet/IScoreSheetService";
import type { IMaterialService } from "../../../Domain/services/material/IMaterialService";
import type { AppServices } from "../services";

/**
 * Separate builder module (rather than folding into `buildSubjectServices.ts`) because
 * `SubjectTemplateService` needs both the subject domain's `subjectService` AND the academic
 * domain's `scoreSheetService` — `buildAcademicServices` runs after `buildSubjectServices` in
 * `buildServices`, so this can only be constructed once both results exist. Called from
 * `services.ts` after both builders instead of `new`-ing the service inline there.
 */
export function buildSubjectTemplateServices(
  subjectService: ISubjectService,
  scoreSheetService: IScoreSheetService,
  materialService: IMaterialService,
): Pick<AppServices, "subjectTemplateService"> {
  return {
    subjectTemplateService: new SubjectTemplateService(subjectService, scoreSheetService, materialService),
  };
}
