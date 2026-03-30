import "reflect-metadata";
import { DataSource } from "typeorm";
import { Student } from "../entities/Student";
import { Session } from "../entities/Session";
import { Attendance } from "../entities/Attendance";
import { Assistant } from "../entities/Assistant";
import { Subject } from "../entities/Subject";
import { StudentSubject } from "../entities/StudentSubject";
import { SubjectAssistant } from "../entities/SubjectAssistant";
import { Notification } from "../entities/Notification";
import { ScoreSheet } from "../entities/ScoreSheet";
import { ScoreColumn } from "../entities/ScoreColumn";
import { ScoreRow } from "../entities/ScoreRow";
import { ScoreCell } from "../entities/ScoreCell";
import { Form } from "../entities/Form";
import { FormQuestion } from "../entities/FormQuestion";
import { FormResponse } from "../entities/FormResponse";
import { TwoFaCode } from "../entities/TwoFaCode";

export const AppDataSource = new DataSource({
  type: "postgres",
  host: process.env.DB_HOST,
  port: parseInt(process.env.DB_PORT ?? "5432"),
  username: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  database: process.env.DB_NAME,
  ssl: process.env.DB_SSL === "true" ? { rejectUnauthorized: false } : false,

  synchronize: process.env.ENV_TYPE === "DEV",
  logging: process.env.ENV_TYPE === "DEV",

   extra: {
    max: 1,                    // MORA biti 1 za Free plan
    min: 0,                    // Ne drži minimalne konekcije
    idleTimeoutMillis: 3000,   // Brzo oslobađanje idle konekcija
    connectionTimeoutMillis: 10000
  },

  entities: [Student, Session, Attendance, Assistant, 
             Subject, StudentSubject, SubjectAssistant, Notification, 
             ScoreSheet, ScoreColumn, ScoreRow, ScoreCell, 
             TwoFaCode, Form, FormQuestion, FormResponse],
});
