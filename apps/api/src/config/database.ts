import "reflect-metadata";
import { DataSource } from "typeorm";
import { Student } from "../entities/Student";
import { Session } from "../entities/Session";
import { Attendance } from "../entities/Attendance";
import { Assistant } from "../entities/Assistant";
import { Subject } from "../entities/Subject";
import { StudentSubject } from "../entities/StudentSubject";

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
    max: 5,
    min: 1,
    idleTimeoutMillis: 10000,
  },

  entities: [Student, Session, Attendance, Assistant, Subject, StudentSubject],
});
