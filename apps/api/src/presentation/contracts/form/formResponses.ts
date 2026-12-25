import { z } from "zod";

const formPermissionSchema = z.enum(["owner", "edit", "view"]);
const formSharePermissionSchema = z.enum(["view", "edit"]);
const answerValueSchema = z.union([z.string(), z.array(z.string())]);
const answersSchema = z.record(z.string(), answerValueSchema);
// Options are a plain list of choice labels (see formSchemas.ts for why this is an
// array, not a record|array union).
const questionOptionsSchema = z.array(z.string());

/** Mirrors `Domain/dto/forms/FormQuestionDto.ts`'s `QuestionCondition` — `value` is always an
 * array (avoids a Kotlin-codegen-breaking union; see that file's doc comment). */
const questionConditionSchema = z.object({
  questionId: z.number().int(),
  operator: z.enum(["equals", "notEquals", "in"]),
  value: z.array(z.string()),
});

/** Mirrors `Domain/dto/forms/FormQuestionDto.ts`. */
export const formQuestionSchema = z.object({
  id: z.number().int(),
  label: z.string(),
  type: z.string(),
  required: z.boolean(),
  options: questionOptionsSchema,
  position: z.number().int(),
  condition: questionConditionSchema.nullable(),
});

/** Mirrors `Domain/dto/forms/FormSummaryDto.ts` (wire shape: `Date` fields serialize to ISO strings). */
export const formSummarySchema = z.object({
  id: z.number().int(),
  assistantId: z.number().int(),
  title: z.string(),
  description: z.string().nullable(),
  publicToken: z.string(),
  isActive: z.boolean(),
  isResultsPublic: z.boolean(),
  openAt: z.string().nullable(),
  closeAt: z.string().nullable(),
  createdAt: z.string(),
  responses: z.number().int(),
  subjectId: z.number().int().nullable(),
  permission: formPermissionSchema,
});

export const formSummaryListSchema = z.array(formSummarySchema);

/** Mirrors `Domain/dto/forms/FormDetailDto.ts`. Used for both assistant-detail and public-by-token responses. */
export const formDetailSchema = z.object({
  id: z.number().int(),
  assistantId: z.number().int(),
  title: z.string(),
  description: z.string().nullable(),
  publicToken: z.string(),
  isActive: z.boolean(),
  isResultsPublic: z.boolean(),
  openAt: z.string().nullable(),
  closeAt: z.string().nullable(),
  createdAt: z.string(),
  updatedAt: z.string(),
  subjectId: z.number().int().nullable(),
  permission: formPermissionSchema,
  questions: z.array(formQuestionSchema),
});

/**
 * `GET /forms/public/:token` mirrors the legacy handler exactly: it never null-checks
 * `findPublicByToken`'s result and sends `result.value` (possibly `null`) straight through
 * as a 200. Preserved as-is rather than "fixed" to a 404, per the behavior-preservation
 * requirement for this migration.
 */
export const formDetailOrNullSchema = formDetailSchema.nullable();

/** Mirrors `Domain/dto/forms/StudentFormDetailDto.ts` — narrower than `formDetailSchema` (no owner-only fields). */
export const studentFormDetailSchema = z.object({
  id: z.number().int(),
  title: z.string(),
  description: z.string().nullable(),
  openAt: z.string().nullable(),
  closeAt: z.string().nullable(),
  subjectId: z.number().int().nullable(),
  questions: z.array(formQuestionSchema),
});

/** Mirrors `Domain/dto/forms/StudentFormSummaryDto.ts`. */
export const studentFormSummarySchema = z.object({
  id: z.number().int(),
  title: z.string(),
  description: z.string().nullable(),
  subjectId: z.number().int(),
  openAt: z.string().nullable(),
  closeAt: z.string().nullable(),
  createdAt: z.string(),
  hasResponded: z.boolean(),
  responseId: z.number().int().nullable(),
});

export const studentFormSummaryListSchema = z.array(studentFormSummarySchema);

/** Mirrors `Domain/dto/forms/StudentFormResponseDto.ts`. `GET /:id/my-response` returns this or `null`. */
export const studentFormResponseSchema = z.object({
  id: z.number().int(),
  formId: z.number().int(),
  answers: answersSchema,
  submittedAt: z.string(),
});

export const studentFormResponseOrNullSchema = studentFormResponseSchema.nullable();

/** Mirrors `Domain/dto/forms/FormResponseDto.ts`. */
export const formResponseSchema = z.object({
  id: z.number().int(),
  answers: answersSchema,
  submittedAt: z.string(),
});

/** Mirrors the `{ questions, responses }` shape returned by `getResponses`/`getPublicResponsesData`. */
export const formResponsesDataSchema = z.object({
  questions: z.array(formQuestionSchema),
  responses: z.array(formResponseSchema),
});

/**
 * `GET /forms/:id/responses` mirrors the legacy handler exactly: it never null-checks
 * `getResponses`'s result and sends `result.value` (possibly `null`) straight through as a
 * 200, same rationale as `formDetailOrNullSchema` above.
 */
export const formResponsesDataOrNullSchema = formResponsesDataSchema.nullable();

const formQuestionStatOptionSchema = z.object({
  text: z.string(),
  count: z.number().int(),
  percentage: z.number(),
});

const formQuestionStatSchema = z.object({
  id: z.number().int(),
  text: z.string(),
  type: z.string(),
  totalResponses: z.number().int(),
  options: z.array(formQuestionStatOptionSchema).optional(),
  answers: z.array(z.string()).optional(),
});

/** Mirrors `IFormResponseService.FormResponseStatsDto`. */
export const formResponseStatsSchema = z.object({
  questions: z.array(formQuestionStatSchema),
});

/**
 * `GET /forms/:id/response-stats` mirrors the legacy handler exactly: it never null-checks
 * `getResponseStats`'s result and sends `result.value` (possibly `null`) straight through as
 * a 200, same rationale as `formDetailOrNullSchema` above.
 */
export const formResponseStatsOrNullSchema = formResponseStatsSchema.nullable();

/** Mirrors `GET /forms/public/:token/results`'s `{ stats, data }` body (note: not a `sendError`/envelope shape). */
export const publicFormResultsSchema = z.object({
  stats: formResponseStatsSchema,
  data: formResponsesDataSchema.nullable(),
});

/** The legacy ad-hoc 404 body for `GET /forms/public/:token/results` when the form itself isn't found — NOT the `errorEnvelopeSchema` shape (no `code`/`params`). */
export const publicFormResultsNotFoundSchema = z.object({
  error: z.string(),
});

/** Mirrors `POST /forms` success body. */
export const createFormResultSchema = z.object({
  id: z.number().int(),
  publicToken: z.string(),
});

/** Mirrors the various `{ message }` bodies across update/delete/share/unshare/submit handlers. */
export const formMessageResultSchema = z.object({
  message: z.string(),
});

/** Mirrors `POST /forms/:id/submit-auth`'s `{ message, id }` body. */
export const submitAuthResultSchema = z.object({
  message: z.string(),
  id: z.number().int(),
});

/** Mirrors `Domain/dto/forms/FormShareDto.ts`. */
export const formShareSchema = z.object({
  assistantId: z.number().int(),
  firstName: z.string(),
  lastName: z.string(),
  email: z.string(),
  permission: formSharePermissionSchema,
});

export const formShareListSchema = z.array(formShareSchema);
