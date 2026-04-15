import { ISubjectAssistantService } from "../subject/ISubjectAssistantService";
import { ISubjectBaseService } from "../subject/ISubjectBaseService";
import { ISubjectEnrollmentService } from "../subject/ISubjectEnrollmentService";

export interface ISubjectService extends 
  ISubjectBaseService, 
  ISubjectAssistantService, 
  ISubjectEnrollmentService {

}