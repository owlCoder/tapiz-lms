import type { QRGenerateResponse } from "../../../../../shared/models/QRGenerateResponse";
import type { SessionType } from "../../../../../shared/models/Session";

export type RollingQRCardProps = {
  initial: QRGenerateResponse & { expiresAt: string };
  subjectId: number;
  sessionType: SessionType;
  onRotated?: (next: QRGenerateResponse) => void;
  onInvalidated?: (sessionId: number) => void;
};
