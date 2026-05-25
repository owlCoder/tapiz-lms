import { ISubjectAssistantService } from "@Domain/services/subject/ISubjectAssistantService";
import { ISubjectBaseService } from "@Domain/services/subject/ISubjectBaseService";
import { ISubjectEnrollmentService } from "@Domain/services/subject/ISubjectEnrollmentService";

export interface ISubjectService extends
  ISubjectBaseService,
  ISubjectAssistantService,
  ISubjectEnrollmentService {}
