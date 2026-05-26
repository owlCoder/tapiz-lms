import { Hono } from "hono";
import { authenticate, authorize } from "../middleware/auth";
import { requireFeature } from "../middleware/planGuard";
import { sendError } from "../middleware/errorHandler";
import { intParam } from "../middleware/params";
import type { IQuizService } from "../../Domain/services/knowledge/IQuizService";
import type { IQuestionBankService } from "../../Domain/services/knowledge/IQuestionBankService";
import type { IPracticalActivityService } from "../../Domain/services/knowledge/IPracticalActivityService";
import type { IQuestionTagService } from "../../Domain/services/knowledge/IQuestionTagService";

export function createKnowledgeRouter(
  quizService: IQuizService,
  bankService: IQuestionBankService,
  practicalService: IPracticalActivityService,
  tagService?: IQuestionTagService,
): Hono {
  const r = new Hono();

  // ═══════════════════════════════════════════════════════════════════
  // QUESTION BANKS
  // ═══════════════════════════════════════════════════════════════════

  // GET /knowledge/banks/subject/:subjectId
  r.get("/banks/subject/:subjectId", authenticate, authorize("assistant"), async (c) => {
    const subjectId = intParam(c.req.param("subjectId"));
    if (isNaN(subjectId)) return sendError(c, "subjectId mora biti broj", 400);
    const result = await bankService.getBanks(subjectId);
    if (!result.ok) return sendError(c, result.error, result.statusCode);
    return c.json(result.value);
  });

  // GET /knowledge/banks/:bankId
  r.get("/banks/:bankId", authenticate, authorize("assistant"), async (c) => {
    const bankId = intParam(c.req.param("bankId"));
    if (isNaN(bankId)) return sendError(c, "bankId mora biti broj", 400);
    const result = await bankService.getBankDetail(bankId);
    if (!result.ok) return sendError(c, result.error, result.statusCode);
    return c.json(result.value);
  });

  // GET /knowledge/banks/:bankId/random?count=N
  r.get("/banks/:bankId/random", authenticate, authorize("assistant"), async (c) => {
    const bankId = intParam(c.req.param("bankId"));
    if (isNaN(bankId)) return sendError(c, "bankId mora biti broj", 400);
    const count = parseInt(c.req.query("count") ?? "10", 10);
    if (isNaN(count) || count < 1 || count > 100) return sendError(c, "count mora biti između 1 i 100", 400);
    const result = await bankService.drawRandomQuestions(bankId, count);
    if (!result.ok) return sendError(c, result.error, result.statusCode);
    return c.json(result.value);
  });

  // POST /knowledge/banks/subject/:subjectId
  r.post("/banks/subject/:subjectId", authenticate, authorize("assistant"), requireFeature("quizzes"), async (c) => {
    const subjectId = intParam(c.req.param("subjectId"));
    if (isNaN(subjectId)) return sendError(c, "subjectId mora biti broj", 400);

    let body: { name?: string };
    try { body = await c.req.json(); } catch { return sendError(c, "Neispravan JSON", 400); }
    if (!body.name?.trim()) return sendError(c, "Naziv banke je obavezan", 400);

    const result = await bankService.createBank(c.get("user").sub, subjectId, { name: body.name });
    if (!result.ok) return sendError(c, result.error, result.statusCode);
    return c.json(result.value, 201);
  });

  // PATCH /knowledge/banks/:bankId
  r.patch("/banks/:bankId", authenticate, authorize("assistant"), async (c) => {
    const bankId = intParam(c.req.param("bankId"));
    if (isNaN(bankId)) return sendError(c, "bankId mora biti broj", 400);

    let body: { name?: string };
    try { body = await c.req.json(); } catch { return sendError(c, "Neispravan JSON", 400); }

    const result = await bankService.updateBank(c.get("user").sub, bankId, body);
    if (!result.ok) return sendError(c, result.error, result.statusCode);
    return c.json(result.value);
  });

  // DELETE /knowledge/banks/:bankId
  r.delete("/banks/:bankId", authenticate, authorize("assistant"), async (c) => {
    const bankId = intParam(c.req.param("bankId"));
    if (isNaN(bankId)) return sendError(c, "bankId mora biti broj", 400);

    const result = await bankService.deleteBank(c.get("user").sub, bankId);
    if (!result.ok) return sendError(c, result.error, result.statusCode);
    return c.json({ message: "Banka pitanja obrisana" });
  });

  // ═══════════════════════════════════════════════════════════════════
  // QUESTIONS
  // ═══════════════════════════════════════════════════════════════════

  // POST /knowledge/banks/:bankId/questions
  r.post("/banks/:bankId/questions", authenticate, authorize("assistant"), async (c) => {
    const bankId = intParam(c.req.param("bankId"));
    if (isNaN(bankId)) return sendError(c, "bankId mora biti broj", 400);

    let body: any;
    try { body = await c.req.json(); } catch { return sendError(c, "Neispravan JSON", 400); }

    const result = await bankService.addQuestion(c.get("user").sub, bankId, body);
    if (!result.ok) return sendError(c, result.error, result.statusCode);
    return c.json(result.value, 201);
  });

  // POST /knowledge/banks/:bankId/questions/bulk
  r.post("/banks/:bankId/questions/bulk", authenticate, authorize("assistant"), async (c) => {
    const bankId = intParam(c.req.param("bankId"));
    if (isNaN(bankId)) return sendError(c, "bankId mora biti broj", 400);

    let body: { questions?: unknown[] };
    try { body = await c.req.json(); } catch { return sendError(c, "Neispravan JSON", 400); }
    if (!Array.isArray(body.questions) || body.questions.length === 0) {
      return sendError(c, "questions mora biti neprazan niz", 400);
    }

    const result = await bankService.addQuestionsBulk(c.get("user").sub, bankId, body.questions as any[]);
    if (!result.ok) return sendError(c, result.error, result.statusCode);
    return c.json(result.value, 201);
  });

  // PATCH /knowledge/banks/:bankId/questions/:questionId
  r.patch("/banks/:bankId/questions/:questionId", authenticate, authorize("assistant"), async (c) => {
    const bankId     = intParam(c.req.param("bankId"));
    const questionId = intParam(c.req.param("questionId"));
    if (isNaN(bankId) || isNaN(questionId)) return sendError(c, "Neispravan ID", 400);

    let body: any;
    try { body = await c.req.json(); } catch { return sendError(c, "Neispravan JSON", 400); }

    const result = await bankService.updateQuestion(c.get("user").sub, bankId, questionId, body);
    if (!result.ok) return sendError(c, result.error, result.statusCode);
    return c.json(result.value);
  });

  // DELETE /knowledge/banks/:bankId/questions/:questionId
  r.delete("/banks/:bankId/questions/:questionId", authenticate, authorize("assistant"), async (c) => {
    const bankId     = intParam(c.req.param("bankId"));
    const questionId = intParam(c.req.param("questionId"));
    if (isNaN(bankId) || isNaN(questionId)) return sendError(c, "Neispravan ID", 400);

    const result = await bankService.deleteQuestion(c.get("user").sub, bankId, questionId);
    if (!result.ok) return sendError(c, result.error, result.statusCode);
    return c.json({ message: "Pitanje obrisano" });
  });

  // ═══════════════════════════════════════════════════════════════════
  // QUIZZES
  // ═══════════════════════════════════════════════════════════════════

  // GET /knowledge/quizzes/subject/:subjectId
  r.get("/quizzes/subject/:subjectId", authenticate, async (c) => {
    const subjectId = intParam(c.req.param("subjectId"));
    if (isNaN(subjectId)) return sendError(c, "subjectId mora biti broj", 400);

    const user = c.get("user");
    const result = await quizService.getQuizzes(subjectId);
    if (!result.ok) return sendError(c, result.error, result.statusCode);
    const quizzes = user.role === "student"
      ? result.value.filter(q => q.status === "open" || q.status === "closed")
      : result.value;
    return c.json(quizzes);
  });

  // GET /knowledge/quizzes/:quizId
  r.get("/quizzes/:quizId", authenticate, async (c) => {
    const quizId = intParam(c.req.param("quizId"));
    if (isNaN(quizId)) return sendError(c, "quizId mora biti broj", 400);
    const result = await quizService.getQuizDetail(quizId);
    if (!result.ok) return sendError(c, result.error, result.statusCode);
    return c.json(result.value);
  });

  // POST /knowledge/quizzes/subject/:subjectId
  r.post("/quizzes/subject/:subjectId", authenticate, authorize("assistant"), requireFeature("quizzes"), async (c) => {
    const subjectId = intParam(c.req.param("subjectId"));
    if (isNaN(subjectId)) return sendError(c, "subjectId mora biti broj", 400);

    let body: any;
    try { body = await c.req.json(); } catch { return sendError(c, "Neispravan JSON", 400); }
    if (!body.title?.trim()) return sendError(c, "Naziv kviza je obavezan", 400);

    const result = await quizService.createQuiz(c.get("user").sub, subjectId, body);
    if (!result.ok) return sendError(c, result.error, result.statusCode);
    return c.json(result.value, 201);
  });

  // PATCH /knowledge/quizzes/:quizId
  r.patch("/quizzes/:quizId", authenticate, authorize("assistant"), async (c) => {
    const quizId = intParam(c.req.param("quizId"));
    if (isNaN(quizId)) return sendError(c, "quizId mora biti broj", 400);

    let body: any;
    try { body = await c.req.json(); } catch { return sendError(c, "Neispravan JSON", 400); }

    const result = await quizService.updateQuiz(c.get("user").sub, quizId, body);
    if (!result.ok) return sendError(c, result.error, result.statusCode);
    return c.json(result.value);
  });

  // DELETE /knowledge/quizzes/:quizId
  r.delete("/quizzes/:quizId", authenticate, authorize("assistant"), async (c) => {
    const quizId = intParam(c.req.param("quizId"));
    if (isNaN(quizId)) return sendError(c, "quizId mora biti broj", 400);

    const result = await quizService.deleteQuiz(c.get("user").sub, quizId);
    if (!result.ok) return sendError(c, result.error, result.statusCode);
    return c.json({ message: "Kviz obrisan" });
  });

  // GET /knowledge/quizzes/:quizId/results — asistent vidi sve predaje
  r.get("/quizzes/:quizId/results", authenticate, authorize("assistant"), async (c) => {
    const quizId = intParam(c.req.param("quizId"));
    if (isNaN(quizId)) return sendError(c, "quizId mora biti broj", 400);
    const result = await quizService.getResults(quizId, c.get("user").sub);
    if (!result.ok) return sendError(c, result.error, result.statusCode);
    return c.json(result.value);
  });

  // GET /knowledge/quizzes/:quizId/question-stats — statistike po pitanjima
  r.get("/quizzes/:quizId/question-stats", authenticate, authorize("assistant"), async (c) => {
    const quizId = intParam(c.req.param("quizId"));
    if (isNaN(quizId)) return sendError(c, "quizId mora biti broj", 400);
    const result = await quizService.getQuestionStats(quizId, c.get("user").sub);
    if (!result.ok) return sendError(c, result.error, result.statusCode);
    return c.json(result.value);
  });

  // ═══════════════════════════════════════════════════════════════════
  // QUIZ ATTEMPTS (student)
  // ═══════════════════════════════════════════════════════════════════

  // POST /knowledge/quizzes/:quizId/start
  r.post("/quizzes/:quizId/start", authenticate, authorize("student"), async (c) => {
    const quizId = intParam(c.req.param("quizId"));
    if (isNaN(quizId)) return sendError(c, "quizId mora biti broj", 400);
    const result = await quizService.startAttempt(quizId, c.get("user").sub);
    if (!result.ok) return sendError(c, result.error, result.statusCode);
    return c.json(result.value, 201);
  });

  // POST /knowledge/attempts/:attemptId/submit
  r.post("/attempts/:attemptId/submit", authenticate, authorize("student"), async (c) => {
    const attemptId = intParam(c.req.param("attemptId"));
    if (isNaN(attemptId)) return sendError(c, "attemptId mora biti broj", 400);

    let body: any;
    try { body = await c.req.json(); } catch { return sendError(c, "Neispravan JSON", 400); }
    if (!Array.isArray(body.answers)) return sendError(c, "answers mora biti niz", 400);

    const result = await quizService.submitAttempt(attemptId, c.get("user").sub, body);
    if (!result.ok) return sendError(c, result.error, result.statusCode);
    return c.json(result.value);
  });

  // GET /knowledge/attempts/:attemptId/result
  r.get("/attempts/:attemptId/result", authenticate, authorize("student"), async (c) => {
    const attemptId = intParam(c.req.param("attemptId"));
    if (isNaN(attemptId)) return sendError(c, "attemptId mora biti broj", 400);
    const result = await quizService.getAttemptResult(attemptId, c.get("user").sub);
    if (!result.ok) return sendError(c, result.error, result.statusCode);
    return c.json(result.value);
  });

  // GET /knowledge/quizzes/:quizId/my-attempts — student vidi sve svoje pokušaje
  r.get("/quizzes/:quizId/my-attempts", authenticate, authorize("student"), async (c) => {
    const quizId = intParam(c.req.param("quizId"));
    if (isNaN(quizId)) return sendError(c, "quizId mora biti broj", 400);
    const result = await quizService.getMyAttempts(quizId, c.get("user").sub);
    if (!result.ok) return sendError(c, result.error, result.statusCode);
    return c.json(result.value);
  });

  // GET /knowledge/attempts/:attemptId/result-assistant — asistent vidi detalje pokušaja
  r.get("/attempts/:attemptId/result-assistant", authenticate, authorize("assistant"), async (c) => {
    const attemptId = intParam(c.req.param("attemptId"));
    if (isNaN(attemptId)) return sendError(c, "attemptId mora biti broj", 400);
    const result = await quizService.getAttemptResultForAssistant(attemptId, c.get("user").sub);
    if (!result.ok) return sendError(c, result.error, result.statusCode);
    return c.json(result.value);
  });

  // ═══════════════════════════════════════════════════════════════════
  // PRACTICAL ACTIVITIES
  // ═══════════════════════════════════════════════════════════════════

  // GET /knowledge/practical/subject/:subjectId
  r.get("/practical/subject/:subjectId", authenticate, async (c) => {
    const subjectId = intParam(c.req.param("subjectId"));
    if (isNaN(subjectId)) return sendError(c, "subjectId mora biti broj", 400);
    const visibleOnly = c.get("user").role === "student";
    const result = await practicalService.getActivities(subjectId, visibleOnly);
    if (!result.ok) return sendError(c, result.error, result.statusCode);
    return c.json(result.value);
  });

  // GET /knowledge/practical/:activityId
  r.get("/practical/:activityId", authenticate, async (c) => {
    const activityId = intParam(c.req.param("activityId"));
    if (isNaN(activityId)) return sendError(c, "activityId mora biti broj", 400);
    const result = await practicalService.getActivity(activityId);
    if (!result.ok) return sendError(c, result.error, result.statusCode);
    return c.json(result.value);
  });

  // POST /knowledge/practical/subject/:subjectId
  r.post("/practical/subject/:subjectId", authenticate, authorize("assistant"), requireFeature("practical_activities"), async (c) => {
    const subjectId = intParam(c.req.param("subjectId"));
    if (isNaN(subjectId)) return sendError(c, "subjectId mora biti broj", 400);

    let body: any;
    try { body = await c.req.json(); } catch { return sendError(c, "Neispravan JSON", 400); }
    if (!body.title?.trim()) return sendError(c, "Naziv aktivnosti je obavezan", 400);

    const result = await practicalService.createActivity(c.get("user").sub, subjectId, body);
    if (!result.ok) return sendError(c, result.error, result.statusCode);
    return c.json(result.value, 201);
  });

  // PATCH /knowledge/practical/:activityId
  r.patch("/practical/:activityId", authenticate, authorize("assistant"), async (c) => {
    const activityId = intParam(c.req.param("activityId"));
    if (isNaN(activityId)) return sendError(c, "activityId mora biti broj", 400);

    let body: any;
    try { body = await c.req.json(); } catch { return sendError(c, "Neispravan JSON", 400); }

    const result = await practicalService.updateActivity(c.get("user").sub, activityId, body);
    if (!result.ok) return sendError(c, result.error, result.statusCode);
    return c.json(result.value);
  });

  // DELETE /knowledge/practical/:activityId
  r.delete("/practical/:activityId", authenticate, authorize("assistant"), async (c) => {
    const activityId = intParam(c.req.param("activityId"));
    if (isNaN(activityId)) return sendError(c, "activityId mora biti broj", 400);

    const result = await practicalService.deleteActivity(c.get("user").sub, activityId);
    if (!result.ok) return sendError(c, result.error, result.statusCode);
    return c.json({ message: "Aktivnost obrisana" });
  });

  // POST /knowledge/practical/:activityId/attachments — asistent kači zadatak fajlove
  r.post("/practical/:activityId/attachments", authenticate, authorize("assistant"), async (c) => {
    const activityId = intParam(c.req.param("activityId"));
    if (isNaN(activityId)) return sendError(c, "activityId mora biti broj", 400);

    let form: FormData;
    try { form = await c.req.formData(); } catch { return sendError(c, "Neispravan multipart/form-data zahtev", 400); }

    const fileField = form.get("file");
    if (!fileField || typeof fileField === "string") return sendError(c, "Polje 'file' je obavezno", 400);

    const file   = fileField as File;
    const buffer = Buffer.from(await file.arrayBuffer());

    const result = await practicalService.uploadAttachment(
      c.get("user").sub, activityId, file.name, file.type || "application/octet-stream", buffer,
    );
    if (!result.ok) return sendError(c, result.error, result.statusCode);
    return c.json(result.value, 201);
  });

  // DELETE /knowledge/practical/:activityId/attachments/:attachmentId
  r.delete("/practical/:activityId/attachments/:attachmentId", authenticate, authorize("assistant"), async (c) => {
    const activityId   = intParam(c.req.param("activityId"));
    const attachmentId = intParam(c.req.param("attachmentId"));
    if (isNaN(activityId) || isNaN(attachmentId)) return sendError(c, "Neispravan ID", 400);

    const result = await practicalService.deleteAttachment(c.get("user").sub, activityId, attachmentId);
    if (!result.ok) return sendError(c, result.error, result.statusCode);
    return c.json({ message: "Fajl obrisan" });
  });

  // GET /knowledge/practical/attachments/:attachmentId/download
  r.get("/practical/attachments/:attachmentId/download", authenticate, async (c) => {
    const attachmentId = intParam(c.req.param("attachmentId"));
    if (isNaN(attachmentId)) return sendError(c, "Neispravan ID", 400);
    const result = await practicalService.getAttachmentDownloadUrl(attachmentId);
    if (!result.ok) return sendError(c, result.error, result.statusCode);
    return c.json({ url: result.value });
  });

  // GET /knowledge/practical/:activityId/submissions — asistent vidi sve predaje
  r.get("/practical/:activityId/submissions", authenticate, authorize("assistant"), async (c) => {
    const activityId = intParam(c.req.param("activityId"));
    if (isNaN(activityId)) return sendError(c, "activityId mora biti broj", 400);
    const result = await practicalService.getAllSubmissions(c.get("user").sub, activityId);
    if (!result.ok) return sendError(c, result.error, result.statusCode);
    return c.json(result.value);
  });

  // GET /knowledge/practical/:activityId/my-submission — student vidi svoju predaju
  r.get("/practical/:activityId/my-submission", authenticate, authorize("student"), async (c) => {
    const activityId = intParam(c.req.param("activityId"));
    if (isNaN(activityId)) return sendError(c, "activityId mora biti broj", 400);
    const result = await practicalService.getMySubmission(activityId, c.get("user").sub);
    if (!result.ok) return sendError(c, result.error, result.statusCode);
    return c.json(result.value ?? null);
  });

  // POST /knowledge/practical/:activityId/submit — student upload-uje fajl
  r.post("/practical/:activityId/submit", authenticate, authorize("student"), async (c) => {
    const activityId = intParam(c.req.param("activityId"));
    if (isNaN(activityId)) return sendError(c, "activityId mora biti broj", 400);

    let form: FormData;
    try { form = await c.req.formData(); } catch { return sendError(c, "Neispravan multipart/form-data zahtev", 400); }

    const fileField = form.get("file");
    if (!fileField || typeof fileField === "string") return sendError(c, "Polje 'file' je obavezno", 400);

    const file   = fileField as File;
    const buffer = Buffer.from(await file.arrayBuffer());

    const result = await practicalService.uploadSubmissionFile(
      c.get("user").sub, activityId, file.name, file.type || "application/octet-stream", buffer,
    );
    if (!result.ok) return sendError(c, result.error, result.statusCode);
    return c.json(result.value, 201);
  });

  // DELETE /knowledge/practical/:activityId/submit/:fileId — student briše fajl iz predaje
  r.delete("/practical/:activityId/submit/:fileId", authenticate, authorize("student"), async (c) => {
    const activityId = intParam(c.req.param("activityId"));
    const fileId     = intParam(c.req.param("fileId"));
    if (isNaN(activityId) || isNaN(fileId)) return sendError(c, "Neispravan ID", 400);

    const result = await practicalService.deleteSubmissionFile(c.get("user").sub, activityId, fileId);
    if (!result.ok) return sendError(c, result.error, result.statusCode);
    return c.json({ message: "Fajl obrisan" });
  });

  // GET /knowledge/practical/submission-files/:fileId/download
  r.get("/practical/submission-files/:fileId/download", authenticate, async (c) => {
    const fileId = intParam(c.req.param("fileId"));
    if (isNaN(fileId)) return sendError(c, "Neispravan ID", 400);
    const user = c.get("user");
    const result = await practicalService.getSubmissionFileDownloadUrl(fileId, user.sub, user.role as "student" | "assistant");
    if (!result.ok) return sendError(c, result.error, result.statusCode);
    return c.json({ url: result.value });
  });

  // PATCH /knowledge/practical/submissions/:submissionId/grade — asistent ocenjuje
  r.patch("/practical/submissions/:submissionId/grade", authenticate, authorize("assistant"), async (c) => {
    const submissionId = intParam(c.req.param("submissionId"));
    if (isNaN(submissionId)) return sendError(c, "submissionId mora biti broj", 400);

    let body: { score?: number; comment?: string };
    try { body = await c.req.json(); } catch { return sendError(c, "Neispravan JSON", 400); }

    const result = await practicalService.gradeSubmission(c.get("user").sub, submissionId, body);
    if (!result.ok) return sendError(c, result.error, result.statusCode);
    return c.json({ message: "Ocena sačuvana" });
  });

  // ═══════════════════════════════════════════════════════════════════
  // QUESTION TAGS (Feature 7)
  // ═══════════════════════════════════════════════════════════════════

  if (tagService) {
    r.get("/banks/:bankId/tags", authenticate, authorize("assistant"), async (c) => {
      const bankId = intParam(c.req.param("bankId"));
      if (isNaN(bankId)) return sendError(c, "bankId mora biti broj", 400);
      const result = await tagService.listTags(bankId, c.get("user").sub);
      if (!result.ok) return sendError(c, result.error, result.statusCode);
      return c.json(result.value);
    });

    r.post("/banks/:bankId/tags", authenticate, authorize("assistant"), async (c) => {
      const bankId = intParam(c.req.param("bankId"));
      if (isNaN(bankId)) return sendError(c, "bankId mora biti broj", 400);
      const body = await c.req.json() as { name: string; color?: string };
      if (!body.name?.trim()) return sendError(c, "name je obavezan", 400);
      const result = await tagService.createTag(bankId, c.get("user").sub, body.name.trim(), body.color);
      if (!result.ok) return sendError(c, result.error, result.statusCode);
      return c.json(result.value, 201);
    });

    r.delete("/tags/:tagId", authenticate, authorize("assistant"), async (c) => {
      const tagId = intParam(c.req.param("tagId"));
      if (isNaN(tagId)) return sendError(c, "tagId mora biti broj", 400);
      const result = await tagService.deleteTag(tagId, c.get("user").sub);
      if (!result.ok) return sendError(c, result.error, result.statusCode);
      return c.json({ message: "Tag obrisan" });
    });

    r.put("/questions/:questionId/tags", authenticate, authorize("assistant"), async (c) => {
      const questionId = intParam(c.req.param("questionId"));
      if (isNaN(questionId)) return sendError(c, "questionId mora biti broj", 400);
      const body = await c.req.json() as { tagIds: number[] };
      if (!Array.isArray(body.tagIds)) return sendError(c, "tagIds mora biti niz", 400);
      const result = await tagService.setQuestionTags(questionId, c.get("user").sub, body.tagIds);
      if (!result.ok) return sendError(c, result.error, result.statusCode);
      return c.json({ message: "Tagovi postavljeni" });
    });

    r.post("/banks/:bankId/draw-by-distribution", authenticate, authorize("assistant"), async (c) => {
      const bankId = intParam(c.req.param("bankId"));
      if (isNaN(bankId)) return sendError(c, "bankId mora biti broj", 400);
      const body = await c.req.json() as { distribution: { tagId: number; count: number }[] };
      if (!Array.isArray(body.distribution)) return sendError(c, "distribution mora biti niz", 400);
      const result = await tagService.drawByDistribution(bankId, c.get("user").sub, body.distribution);
      if (!result.ok) return sendError(c, result.error, result.statusCode);
      return c.json(result.value);
    });
  }

  return r;
}
