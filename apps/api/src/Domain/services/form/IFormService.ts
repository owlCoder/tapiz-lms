import { IFormBaseService } from "./IFormBaseService";
import { IFormPublicService } from "./IFormPublicService";
import { IFormResponseService } from "./IFormResponseService";

export interface IFormService extends 
  IFormBaseService, 
  IFormResponseService, 
  IFormPublicService {
}