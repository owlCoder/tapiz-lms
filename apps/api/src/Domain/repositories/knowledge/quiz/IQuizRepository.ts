import type { IQuizReadRepository } from "@Domain/repositories/knowledge/quiz/IQuizReadRepository";
import type { IQuizWriteRepository } from "@Domain/repositories/knowledge/quiz/IQuizWriteRepository";
import type { IQuizAttemptRepository } from "@Domain/repositories/knowledge/quiz/IQuizAttemptRepository";

export type { IQuizReadRepository } from "@Domain/repositories/knowledge/quiz/IQuizReadRepository";
export type { IQuizWriteRepository } from "@Domain/repositories/knowledge/quiz/IQuizWriteRepository";
export type { IQuizAttemptRepository } from "@Domain/repositories/knowledge/quiz/IQuizAttemptRepository";

export interface IQuizRepository
  extends IQuizReadRepository,
    IQuizWriteRepository,
    IQuizAttemptRepository {}
