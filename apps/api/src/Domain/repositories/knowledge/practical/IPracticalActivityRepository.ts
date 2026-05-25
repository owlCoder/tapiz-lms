import type { IPracticalActivityReadRepository } from "@Domain/repositories/knowledge/practical/IPracticalActivityReadRepository";
import type { IPracticalActivityWriteRepository } from "@Domain/repositories/knowledge/practical/IPracticalActivityWriteRepository";
import type { IActivityAttachmentRepository } from "@Domain/repositories/knowledge/practical/IActivityAttachmentRepository";
import type { IActivitySubmissionRepository } from "@Domain/repositories/knowledge/practical/IActivitySubmissionRepository";

export type { IPracticalActivityReadRepository } from "@Domain/repositories/knowledge/practical/IPracticalActivityReadRepository";
export type { IPracticalActivityWriteRepository } from "@Domain/repositories/knowledge/practical/IPracticalActivityWriteRepository";
export type { IActivityAttachmentRepository } from "@Domain/repositories/knowledge/practical/IActivityAttachmentRepository";
export type { IActivitySubmissionRepository } from "@Domain/repositories/knowledge/practical/IActivitySubmissionRepository";

export interface IPracticalActivityRepository
  extends IPracticalActivityReadRepository,
    IPracticalActivityWriteRepository,
    IActivityAttachmentRepository,
    IActivitySubmissionRepository {}
