import { ISubjectAssistantService } from "./ISubjectAssistantService";
import { ISubjectBaseService } from "./ISubjectBaseService";
import { ISubjectEnrollmentService } from "./ISubjectEnrollmentService";

export interface ISubjectService extends
  ISubjectBaseService,
  ISubjectAssistantService,
  ISubjectEnrollmentService {}
