import type { IQuizReadRepository } from "./IQuizReadRepository";
import type { IQuizWriteRepository } from "./IQuizWriteRepository";
import type { IQuizAttemptRepository } from "./IQuizAttemptRepository";

export type { IQuizReadRepository } from "./IQuizReadRepository";
export type { IQuizWriteRepository } from "./IQuizWriteRepository";
export type { IQuizAttemptRepository } from "./IQuizAttemptRepository";

export interface IQuizRepository
  extends IQuizReadRepository,
    IQuizWriteRepository,
    IQuizAttemptRepository {}
