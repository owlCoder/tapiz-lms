import { AppDataSource } from "../../config/database";
import { Notification, NotificationType } from "../../entities/Notification";
import { Student } from "../../entities/Student";
import { Subject } from "../../entities/Subject";
import { ErrorCode, StatusByCode } from "../../core/ErrorCode";
import { Result, Ok, Err } from "../../core/Result";

export class NotificationRepository {
  private get repo() {
    return AppDataSource.getRepository(Notification);
  }

  async findUnreadByStudent(studentId: number): Promise<Result<Notification[]>> {
    try {
      const rows = await this.repo.find({
        where: { student: { id: studentId }, isRead: false },
        relations: ["subject"],
        order: { createdAt: "DESC" },
        take: 20,
      });
      return Ok(rows);
    } catch {
      return Err("Greška pri učitavanju notifikacija", StatusByCode[ErrorCode.INTERNAL]);
    }
  }

  async findAllByStudent(studentId: number): Promise<Result<Notification[]>> {
    try {
      const rows = await this.repo.find({
        where: { student: { id: studentId } },
        relations: ["subject"],
        order: { createdAt: "DESC" },
        take: 50,
      });
      return Ok(rows);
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

  async create(
    student: Student,
    subject: Subject | undefined,
    type: NotificationType,
    message: string,
  ): Promise<Result<Notification>> {
    try {
      const entity = this.repo.create({ student, subject, type, message });
      return Ok(await this.repo.save(entity));
    } catch {
      return Err("Greška pri kreiranju notifikacije", StatusByCode[ErrorCode.INTERNAL]);
    }
  }

  /** Check if a similar unread notification already exists (avoid duplicates) */
  async existsUnread(studentId: number, subjectId: number, type: NotificationType): Promise<Result<boolean>> {
    try {
      const count = await this.repo.count({
        where: {
          student: { id: studentId },
          subject: { id: subjectId },
          type,
          isRead: false,
        },
      });
      return Ok(count > 0);
    } catch {
      return Err("Greška pri proveri notifikacija", StatusByCode[ErrorCode.INTERNAL]);
    }
  }
}
