import { IFormBaseService } from "@Domain/services/form/IFormBaseService";
import { IFormPublicService } from "@Domain/services/form/IFormPublicService";
import { IFormResponseService } from "@Domain/services/form/IFormResponseService";

export interface IFormService extends 
  IFormBaseService, 
  IFormResponseService, 
  IFormPublicService {
}