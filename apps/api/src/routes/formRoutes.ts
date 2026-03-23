import { Request, Response, Router, NextFunction } from "express";
import { authenticate, authorize, AuthRequest } from "../middlewares/auth";
import { sendError } from "../middlewares/errorHandler";
import { AppDataSource } from "../config/database";
import { randomBytes } from "crypto";

const router = Router();

// ─── Helper ───────────────────────────────────────────────────────────────────
function token() { return randomBytes(32).toString("hex"); }

// ─── Assistant: list own forms ────────────────────────────────────────────────
router.get("/", authenticate, authorize("assistant"),
  async (req: AuthRequest, res: Response, next: NextFunction) => {
    try {
      const rows = await AppDataSource.query(
        `SELECT f.id, f.title, f.description, f."publicToken", f."isActive", f."createdAt",
                COUNT(r.id)::int AS responses
         FROM forms f
         LEFT JOIN form_responses r ON r.form_id = f.id
         WHERE f.assistant_id = $1
         GROUP BY f.id
         ORDER BY f."createdAt" DESC`,
        [req.user!.sub],
      );
      res.json(rows);
    } catch (e) { next(e); }
  },
);

// ─── Assistant: create form ───────────────────────────────────────────────────
router.post("/", authenticate, authorize("assistant"),
  async (req: AuthRequest, res: Response, next: NextFunction) => {
    try {
      const { title, description, questions } = req.body;
      if (!title) return sendError(res, "Naslov je obavezan", 400);

      const [form] = await AppDataSource.query(
        `INSERT INTO forms (title, description, "publicToken", assistant_id)
         VALUES ($1, $2, $3, $4) RETURNING id, "publicToken"`,
        [title, description ?? null, token(), req.user!.sub],
      );

      if (questions && Array.isArray(questions) && questions.length > 0) {
        for (let i = 0; i < questions.length; i++) {
          const q = questions[i];
          await AppDataSource.query(
            `INSERT INTO form_questions (form_id, label, type, required, options, position)
             VALUES ($1, $2, $3, $4, $5, $6)`,
            [form.id, q.label, q.type ?? "text", q.required ?? false,
             q.options ? JSON.stringify(q.options) : null, i],
          );
        }
      }

      res.status(201).json({ id: form.id, publicToken: form.publicToken });
    } catch (e) { next(e); }
  },
);

// ─── Assistant: get single form with questions ────────────────────────────────
router.get("/:id", authenticate, authorize("assistant"),
  async (req: AuthRequest, res: Response, next: NextFunction) => {
    try {
      const [form] = await AppDataSource.query(
        `SELECT * FROM forms WHERE id = $1 AND assistant_id = $2`,
        [req.params.id, req.user!.sub],
      );
      if (!form) return sendError(res, "Forma nije pronađena", 404);

      const questions = await AppDataSource.query(
        `SELECT * FROM form_questions WHERE form_id = $1 ORDER BY position ASC`,
        [form.id],
      );

      res.json({ ...form, questions: questions.map((q: any) => ({
        ...q, options: q.options ? JSON.parse(q.options) : [],
      })) });
    } catch (e) { next(e); }
  },
);

// ─── Assistant: update form ───────────────────────────────────────────────────
router.put("/:id", authenticate, authorize("assistant"),
  async (req: AuthRequest, res: Response, next: NextFunction) => {
    try {
      const { title, description, questions, isActive } = req.body;
      const [form] = await AppDataSource.query(
        `SELECT id FROM forms WHERE id = $1 AND assistant_id = $2`,
        [req.params.id, req.user!.sub],
      );
      if (!form) return sendError(res, "Forma nije pronađena", 404);

      await AppDataSource.query(
        `UPDATE forms SET title = COALESCE($1, title), description = COALESCE($2, description),
         "isActive" = COALESCE($3, "isActive"), "updatedAt" = NOW() WHERE id = $4`,
        [title ?? null, description ?? null, isActive ?? null, form.id],
      );

      if (questions && Array.isArray(questions)) {
        await AppDataSource.query(`DELETE FROM form_questions WHERE form_id = $1`, [form.id]);
        for (let i = 0; i < questions.length; i++) {
          const q = questions[i];
          await AppDataSource.query(
            `INSERT INTO form_questions (form_id, label, type, required, options, position)
             VALUES ($1, $2, $3, $4, $5, $6)`,
            [form.id, q.label, q.type ?? "text", q.required ?? false,
             q.options ? JSON.stringify(q.options) : null, i],
          );
        }
      }

      res.json({ message: "Forma ažurirana" });
    } catch (e) { next(e); }
  },
);

// ─── Assistant: delete form ───────────────────────────────────────────────────
router.delete("/:id", authenticate, authorize("assistant"),
  async (req: AuthRequest, res: Response, next: NextFunction) => {
    try {
      const result = await AppDataSource.query(
        `DELETE FROM forms WHERE id = $1 AND assistant_id = $2 RETURNING id`,
        [req.params.id, req.user!.sub],
      );
      if (result.length === 0) return sendError(res, "Forma nije pronađena", 404);
      res.json({ message: "Forma obrisana" });
    } catch (e) { next(e); }
  },
);

// ─── Assistant: get responses ─────────────────────────────────────────────────
router.get("/:id/responses", authenticate, authorize("assistant"),
  async (req: AuthRequest, res: Response, next: NextFunction) => {
    try {
      const [form] = await AppDataSource.query(
        `SELECT id FROM forms WHERE id = $1 AND assistant_id = $2`,
        [req.params.id, req.user!.sub],
      );
      if (!form) return sendError(res, "Forma nije pronađena", 404);

      const questions = await AppDataSource.query(
        `SELECT id, label, type, position FROM form_questions WHERE form_id = $1 ORDER BY position ASC`,
        [form.id],
      );
      const responses = await AppDataSource.query(
        `SELECT id, answers, "submittedAt" FROM form_responses WHERE form_id = $1 ORDER BY "submittedAt" DESC`,
        [form.id],
      );

      res.json({ questions, responses });
    } catch (e) { next(e); }
  },
);

// ─── Public: get form by token (no auth) ─────────────────────────────────────
router.get("/public/:token", async (req: Request, res: Response, next: NextFunction) => {
  try {
    const [form] = await AppDataSource.query(
      `SELECT id, title, description FROM forms WHERE "publicToken" = $1 AND "isActive" = TRUE`,
      [req.params.token],
    );
    if (!form) return sendError(res, "Forma nije dostupna", 404);

    const questions = await AppDataSource.query(
      `SELECT id, label, type, required, options, position FROM form_questions
       WHERE form_id = $1 ORDER BY position ASC`,
      [form.id],
    );

    res.json({ ...form, questions: questions.map((q: any) => ({
      ...q, options: q.options ? JSON.parse(q.options) : [],
    })) });
  } catch (e) { next(e); }
});

// ─── Public: submit response ──────────────────────────────────────────────────
router.post("/public/:token/submit", async (req: Request, res: Response, next: NextFunction) => {
  try {
    const [form] = await AppDataSource.query(
      `SELECT id FROM forms WHERE "publicToken" = $1 AND "isActive" = TRUE`,
      [req.params.token],
    );
    if (!form) return sendError(res, "Forma nije dostupna", 404);

    const { answers } = req.body;
    if (!answers || typeof answers !== "object") return sendError(res, "Odgovori su obavezni", 400);

    const ip = (req.headers["x-forwarded-for"] as string)?.split(",")[0]?.trim()
      ?? req.socket.remoteAddress ?? null;

    await AppDataSource.query(
      `INSERT INTO form_responses (form_id, answers, ip) VALUES ($1, $2, $3)`,
      [form.id, JSON.stringify(answers), ip],
    );

    res.status(201).json({ message: "Odgovor je sačuvan" });
  } catch (e) { next(e); }
});

export default router;
