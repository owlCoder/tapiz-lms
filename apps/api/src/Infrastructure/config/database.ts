import "reflect-metadata";
import { DataSource } from "typeorm";
import { Student } from "../../Domain/models/Student";
import { Session } from "../../Domain/models/Session";
import { Attendance } from "../../Domain/models/Attendance";
import { Assistant } from "../../Domain/models/Assistant";
import { Subject } from "../../Domain/models/Subject";
import { StudentSubject } from "../../Domain/models/StudentSubject";
import { SubjectAssistant } from "../../Domain/models/SubjectAssistant";
import { Notification } from "../../Domain/models/Notification";
import { ScoreSheet } from "../../Domain/models/ScoreSheet";
import { ScoreColumn } from "../../Domain/models/ScoreColumn";
import { ScoreRow } from "../../Domain/models/ScoreRow";
import { ScoreCell } from "../../Domain/models/ScoreCell";
import { Form } from "../../Domain/models/Form";
import { FormQuestion } from "../../Domain/models/FormQuestion";
import { FormResponse } from "../../Domain/models/FormResponse";
import { SheetVersion } from "../../Domain/models/SheetVersion";

export const AppDataSource = new DataSource({
  type: "postgres",
  host: process.env.DB_HOST,
  port: parseInt(process.env.DB_PORT ?? "5432"),
  username: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  database: process.env.DB_NAME,
  ssl: process.env.DB_SSL === "true" ? { rejectUnauthorized: false } : false,

  synchronize: false,
  logging: false,

  extra: {
    max: 1,                       // Ostavi 1 — jedan pool po serverless instanci
    min: 0,
    idleTimeoutMillis: 200,        // Agresivno puštanje idle konekcija u serverless
    connectionTimeoutMillis: 5000, // Povećaj sa 3000 → 5000 da ne failuje prebrzo
    statement_timeout: 8000,       // Ubij querije koji traju > 8s
    query_timeout: 8000,
  },

  entities: [Student, Session, Attendance, Assistant,
    Subject, StudentSubject, SubjectAssistant, Notification,
    ScoreSheet, ScoreColumn, ScoreRow, ScoreCell, SheetVersion,
    Form, FormQuestion, FormResponse],
});
