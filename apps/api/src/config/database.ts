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
  host: process.env.DB_HOST ?? "localhost",
  port: parseInt(process.env.DB_PORT ?? "5432"),
  username: process.env.DB_USER ?? "postgres",
  password: process.env.DB_PASSWORD ?? "",
  database: process.env.DB_NAME ?? "attendance_db",
  ssl: process.env.DB_SSL === "true" ? { rejectUnauthorized: false } : false,
  synchronize: true,
  logging: false,
  entities: [Student, Session, Attendance, Assistant, Subject, StudentSubject],
  migrations: [],
  subscribers: [],
});
