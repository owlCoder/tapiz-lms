import { IFormBaseService } from "../form/IFormBaseService";
import { IFormPublicService } from "../form/IFormPublicService";
import { IFormResponseService } from "../form/IFormResponseService";

export interface IFormService extends 
  IFormBaseService, 
  IFormResponseService, 
  IFormPublicService {
}