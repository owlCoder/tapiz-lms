import type { IQuestionBankReadRepository } from "@Domain/repositories/knowledge/bank/IQuestionBankReadRepository";
import type { IQuestionBankWriteRepository } from "@Domain/repositories/knowledge/bank/IQuestionBankWriteRepository";
import type { IQuestionRepository } from "@Domain/repositories/knowledge/bank/IQuestionRepository";

export type { IQuestionBankReadRepository } from "@Domain/repositories/knowledge/bank/IQuestionBankReadRepository";
export type { IQuestionBankWriteRepository } from "@Domain/repositories/knowledge/bank/IQuestionBankWriteRepository";
export type { IQuestionRepository } from "@Domain/repositories/knowledge/bank/IQuestionRepository";

export interface IQuestionBankRepository
  extends IQuestionBankReadRepository,
    IQuestionBankWriteRepository,
    IQuestionRepository {}
