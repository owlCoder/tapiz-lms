import { useEffect } from "react";
import { useTranslation } from "react-i18next";
import { BaseModal, Button, Camera, Check, Scan } from "@tapizlabs/ui";
import { CardViewfinder } from "./CardViewfinder";
import { useCardScanner } from "./useCardScanner";
import type { RecordedScan } from "./ArrivalsList";

interface Props {
  subjectId: number;
  sessionId: number;
  /** Which session the scans go to, so they do not end up in the wrong one. */
  sessionLabel: string;
  onRecorded: (scan: RecordedScan) => void;
  onClose: () => void;
}

/** The camera for students who show their own code; it starts as soon as it opens. */
export function CardScanDialog({ subjectId, sessionId, sessionLabel, onRecorded, onClose }: Props) {
  const { t } = useTranslation("attendance");
  const scanner = useCardScanner(subjectId, sessionId, onRecorded);
  const { start } = scanner;

  useEffect(() => {
    void start();
    // Once, when the dialog opens.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <BaseModal
      isOpen
      onClose={onClose}
      size="lg"
      title={t("scanStudents.page.title")}
      subtitle={sessionLabel}
      icon={<Scan size={18} />}
      closeOnBackdrop={false}
      footer={<>
        {!scanner.scanning && <Button variant="secondary" icon={<Camera size={15} />} onClick={() => { void start(); }}>{t("scanStudents.page.startBtn")}</Button>}
        <Button variant="primary" icon={<Check size={15} />} onClick={onClose}>{t("checkIn.done")}</Button>
      </>}
    >
      <CardViewfinder
        videoRef={scanner.videoRef}
        canvasRef={scanner.canvasRef}
        scanning={scanner.scanning}
        cameraError={scanner.cameraError}
        result={scanner.result}
        soundOn={scanner.soundOn}
        onToggleSound={scanner.toggleSound}
      />
    </BaseModal>
  );
}
