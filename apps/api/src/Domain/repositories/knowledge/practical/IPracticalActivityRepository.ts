import type { IPracticalActivityReadRepository } from "./IPracticalActivityReadRepository";
import type { IPracticalActivityWriteRepository } from "./IPracticalActivityWriteRepository";
import type { IActivityAttachmentRepository } from "./IActivityAttachmentRepository";
import type { IActivitySubmissionRepository } from "./IActivitySubmissionRepository";

export type { IPracticalActivityReadRepository } from "./IPracticalActivityReadRepository";
export type { IPracticalActivityWriteRepository } from "./IPracticalActivityWriteRepository";
export type { IActivityAttachmentRepository } from "./IActivityAttachmentRepository";
export type { IActivitySubmissionRepository } from "./IActivitySubmissionRepository";

export interface IPracticalActivityRepository
  extends IPracticalActivityReadRepository,
    IPracticalActivityWriteRepository,
    IActivityAttachmentRepository,
    IActivitySubmissionRepository {}
