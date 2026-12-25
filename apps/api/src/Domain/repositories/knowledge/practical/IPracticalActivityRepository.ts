import type { IPracticalActivityReadRepository } from "./IPracticalActivityReadRepository";
import type { IPracticalActivityWriteRepository } from "./IPracticalActivityWriteRepository";
import type { IActivityAttachmentRepository } from "./IActivityAttachmentRepository";
import type { IActivitySubmissionRepository } from "./IActivitySubmissionRepository";

;
;
;
;

export interface IPracticalActivityRepository
  extends IPracticalActivityReadRepository,
    IPracticalActivityWriteRepository,
    IActivityAttachmentRepository,
    IActivitySubmissionRepository {}
