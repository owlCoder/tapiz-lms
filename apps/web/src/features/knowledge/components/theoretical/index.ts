// Auto-generated feature barrel. Keep exports explicit to avoid TS2308 name collisions.
export { ExamDrawView } from "./exams/ExamDrawView";
export { DrawnQuestionsList, ExamDrawControls, ExamDrawLoadingState, ExamDrawEmptyState, TagDistributionPanel, useExamDrawManager } from "./exams/exam-draw-view";
export { BankTagsPanel, QuestionBankDetail, QuestionBankList, QuestionTagSelector } from "./question-bank";
export { QuestionCard, QuestionInlineForm, TRUE_FALSE_OPTION_TEXT, createEmptyQuestionForm, resolveTrueFalseCorrect, useQuestionBankDetailManager } from "./question-bank/question-bank-detail";
export type { QuestionType, TrueFalseCorrect, QuestionFormState, QuestionWithTags } from "./question-bank/question-bank-detail";
export { QuestionBankImportSection } from "./question-bank/question-bank-list";
export { QuizInlineForm, QuizList, QuizQuestionStats, QuizResults, SkeletonQuizList, StudentQuizView } from "./quizzes";
export type { FormMode, QuizFormState } from "./quizzes/QuizInlineForm";
export { QuizAvailabilitySection, QuizGeneralSection, QuizQuestionSelectionSection, QuizScoreColumnSection, useQuizAvailabilityManager, useQuizInlineFormManager } from "./quizzes/quiz-inline-form";
export type { QuizInlineFormProps, ScoreColumnOption } from "./quizzes/quiz-inline-form";
export { QuizListItem, useQuizListManager } from "./quizzes/quiz-list";
export { AttemptAnswerPanel, DistributionChart, QuizResultsSkeleton, SubmissionsTable, formatAttemptDate, formatScorePercent, groupByStudent } from "./quizzes/quiz-results";
export type { StudentGroup } from "./quizzes/quiz-results";
export { AttemptAnswersPanel, QuizAttemptHistory, QuizCard, StudentQuizViewEmpty, StudentQuizViewSkeleton, formatQuizDate } from "./quizzes/student-quiz-view";
