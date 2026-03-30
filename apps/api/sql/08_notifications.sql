-- Tabela: notifications
CREATE TABLE notifications (
  id          SERIAL      PRIMARY KEY,
  student_id  INTEGER     NOT NULL REFERENCES students(id) ON DELETE CASCADE,
  subject_id  INTEGER              REFERENCES subjects(id) ON DELETE CASCADE,
  type        VARCHAR(50) NOT NULL DEFAULT 'ABSENCE_WARNING',
  message     TEXT        NOT NULL,
  "isRead"    BOOLEAN     NOT NULL DEFAULT FALSE,
  "createdAt" TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_notifications_student_id ON notifications (student_id);
CREATE INDEX idx_notifications_unread     ON notifications (student_id, "isRead");