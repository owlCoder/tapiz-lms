import type { IQuestionBankReadRepository } from "./IQuestionBankReadRepository";
import type { IQuestionBankWriteRepository } from "./IQuestionBankWriteRepository";
import type { IQuestionRepository } from "./IQuestionRepository";

export type { IQuestionBankReadRepository } from "./IQuestionBankReadRepository";
export type { IQuestionBankWriteRepository } from "./IQuestionBankWriteRepository";
export type { IQuestionRepository } from "./IQuestionRepository";

export interface IQuestionBankRepository
  extends IQuestionBankReadRepository,
    IQuestionBankWriteRepository,
    IQuestionRepository {}
