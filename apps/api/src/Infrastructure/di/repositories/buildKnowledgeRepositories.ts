import type { Db } from "../../db/index";
import { QuestionBankRepository } from "../../repositories/knowledge/QuestionBankRepository";
import { QuestionRepository } from "../../repositories/knowledge/QuestionRepository";
import { QuestionTagRepository } from "../../repositories/knowledge/QuestionTagRepository";
import { QuizReadRepository } from "../../repositories/knowledge/QuizReadRepository";
import { QuizWriteRepository } from "../../repositories/knowledge/QuizWriteRepository";
import { QuizAttemptRepository } from "../../repositories/knowledge/QuizAttemptRepository";
import { QuizTeamWindowRepository } from "../../repositories/knowledge/QuizTeamWindowRepository";
import { QuizAttemptLifecycleRepository } from "../../repositories/knowledge/QuizAttemptLifecycleRepository";
import { QuizAttemptQueryRepository } from "../../repositories/knowledge/QuizAttemptQueryRepository";
import { PracticalActivityRepository } from "../../repositories/knowledge/PracticalActivityRepository";
import { ActivityAttachmentRepository } from "../../repositories/knowledge/ActivityAttachmentRepository";
import { ActivitySubmissionRepository } from "../../repositories/knowledge/ActivitySubmissionRepository";
import type { ILogger } from "../../../Domain/ports/ILogger";

interface KnowledgeRepositories {
  questionBankRepo: QuestionBankRepository;
  questionRepo: QuestionRepository;
  questionTagRepo: QuestionTagRepository;
  quizReadRepo: QuizReadRepository;
  quizWriteRepo: QuizWriteRepository;
  quizAttemptRepo: QuizAttemptRepository;
  quizTeamWindowRepo: QuizTeamWindowRepository;
  practicalRepo: PracticalActivityRepository;
}

export function buildKnowledgeRepositories(
  repoDb: (name: string) => Db,
  logger: ILogger,
): KnowledgeRepositories {
  const quizAttemptDb = repoDb("QuizAttemptRepository");
  const practicalDb = repoDb("PracticalActivityRepository");
  const activityAttachmentRepo = new ActivityAttachmentRepository(practicalDb, logger);
  const activitySubmissionRepo = new ActivitySubmissionRepository(practicalDb, logger);
  const quizAttemptLifecycleRepo = new QuizAttemptLifecycleRepository(quizAttemptDb, logger);
  const quizAttemptQueryRepo = new QuizAttemptQueryRepository(quizAttemptDb, logger);

  return {
    questionBankRepo: new QuestionBankRepository(repoDb("QuestionBankRepository"), logger),
    questionRepo: new QuestionRepository(repoDb("QuestionRepository"), logger),
    questionTagRepo: new QuestionTagRepository(repoDb("QuestionTagRepository"), logger),
    quizReadRepo: new QuizReadRepository(repoDb("QuizReadRepository"), logger),
    quizWriteRepo: new QuizWriteRepository(repoDb("QuizWriteRepository"), logger),
    quizAttemptRepo: new QuizAttemptRepository(quizAttemptLifecycleRepo, quizAttemptQueryRepo),
    quizTeamWindowRepo: new QuizTeamWindowRepository(repoDb("QuizTeamWindowRepository"), logger),
    practicalRepo: new PracticalActivityRepository(practicalDb, logger, activityAttachmentRepo, activitySubmissionRepo),
  };
}
