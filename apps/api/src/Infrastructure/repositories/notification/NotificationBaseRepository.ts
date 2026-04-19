import { DataSource, Repository } from "typeorm";
import { Notification, NotificationType } from "../../../Domain/models/Notification";
import { Student } from "../../../Domain/models/Student";
import { Subject } from "../../../Domain/models/Subject";
import { ErrorCode, StatusByCode } from "../../../core/ErrorCode";
import { Result, Ok, Err } from "../../../core/Result";
import { INotificationBaseRepository } from "../../../Domain/repositories/notification/INotificationBaseRepository";
import { paginateQuery, PageQuery, PageResult } from "../../../core/pagination";

export class NotificationBaseRepository implements INotificationBaseRepository {
  private readonly repo: Repository<Notification>;

  constructor(dataSource: DataSource) {
    this.repo = dataSource.getRepository(Notification);
  }

  async findUnreadByStudent(studentId: number): Promise<Result<Notification[]>> {
    try {
      return Ok(await this.repo.find({
        where: { student: { id: studentId }, isRead: false },
        relations: ["subject"],
        order: { createdAt: "DESC" },
        take: 20,
      }));
    } catch {
      return Err("Greška pri učitavanju notifikacija", StatusByCode[ErrorCode.INTERNAL]);
    }
  }

  async findAllByStudent(studentId: number): Promise<Result<Notification[]>> {
    try {
      return Ok(await this.repo.find({
        where: { student: { id: studentId } },
        relations: ["subject"],
        order: { createdAt: "DESC" },
        take: 50,
      }));
    } catch {
      return Err("Greška pri učitavanju notifikacija", StatusByCode[ErrorCode.INTERNAL]);
    }
  }

  async findAllByStudentPaged(studentId: number, query: PageQuery): Promise<Result<PageResult<Notification>>> {
    try {
      const result = await paginateQuery(this.repo, query, {
        where: { student: { id: studentId } },
        relations: ["subject"],
        order: { createdAt: "DESC" },
      });
      return Ok(result);
    } catch {
      return Err("Greška pri učitavanju notifikacija", StatusByCode[ErrorCode.INTERNAL]);
    }
  }

  async markAllRead(studentId: number): Promise<Result<void>> {
    try {
      await this.repo.update({ student: { id: studentId }, isRead: false }, { isRead: true });
      return Ok(undefined);
    } catch {
      return Err("Greška pri ažuriranju notifikacija", StatusByCode[ErrorCode.INTERNAL]);
    }
  }

  async markOneRead(notificationId: number, studentId: number): Promise<Result<void>> {
    try {
      await this.repo.update({ id: notificationId, student: { id: studentId } }, { isRead: true });
      return Ok(undefined);
    } catch {
      return Err("Greška pri ažuriranju notifikacije", StatusByCode[ErrorCode.INTERNAL]);
    }
  }

  async create(student: Student, subject: Subject | undefined, type: NotificationType, message: string): Promise<Result<Notification>> {
    try {
      return Ok(await this.repo.save(this.repo.create({ student, subject, type, message })));
    } catch {
      return Err("Greška pri kreiranju notifikacije", StatusByCode[ErrorCode.INTERNAL]);
    }
  }

  async existsUnread(studentId: number, subjectId: number, type: NotificationType): Promise<Result<boolean>> {
    try {
      const count = await this.repo.count({
        where: { student: { id: studentId }, subject: { id: subjectId }, type, isRead: false },
      });
      return Ok(count > 0);
    } catch {
      return Err("Greška pri proveri notifikacija", StatusByCode[ErrorCode.INTERNAL]);
    }
  }
}
