import type { IQuizCrudService } from "./IQuizCrudService";
import type { IQuizAttemptService } from "./IQuizAttemptService";
import type { IQuizAnalyticsService } from "./IQuizAnalyticsService";

export type { QuestionStatEntry, QuestionStatsDto } from "./IQuizAnalyticsService";

export interface IQuizService extends IQuizCrudService, IQuizAttemptService, IQuizAnalyticsService {}
