import type { RefObject } from "react";
import { Check, Scan, Volume2, VolumeX, X } from "@tapizlabs/ui";
import { useNamespace } from "../../../../i18n/useNamespace";
import type { ScanFeedEntry } from "./useCardScanner";

interface ScanViewfinderProps {
  videoRef: RefObject<HTMLVideoElement | null>;
  canvasRef: RefObject<HTMLCanvasElement | null>;
  scanning: boolean;
  cameraError: boolean;
  /** Shown over the image, where the eyes already are. */
  result: ScanFeedEntry | null;
  soundOn: boolean;
  onToggleSound: () => void;
}

/** The camera picture with the aiming frame and the result of the last scan. */
export function CardViewfinder({ videoRef, canvasRef, scanning, cameraError, result, soundOn, onToggleSound }: ScanViewfinderProps) {
  const { t } = useNamespace("attendance");
  const tone = !result ? "border-white" : result.status === "error" ? "border-warn" : "border-good";
  const soundLabel = t(soundOn ? "scanStudents.page.soundOff" : "scanStudents.page.soundOn");

  return (
    <div
      className={`relative h-[55dvh] min-h-72 overflow-hidden rounded-(--tapiz-radius-card) border border-(--tapiz-card-border) ${scanning ? "bg-black" : "bg-(--tapiz-card-bg)"}`}
    >
      <video ref={videoRef} className="absolute inset-0 h-full w-full object-cover" playsInline muted />
      <canvas ref={canvasRef} className="hidden" />

      {!scanning ? (
        <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 px-6 text-center">
          <span className={`grid size-16 place-items-center rounded-2xl bg-(--tapiz-bg-surface-muted) ${cameraError ? "text-warn" : "text-txt-2"}`}>
            <Scan size={26} />
          </span>
          <h2 className="text-base font-semibold text-txt-1">{t(cameraError ? "scanStudents.page.cameraError" : "scanStudents.page.cameraIdle")}</h2>
          <p className="max-w-sm text-sm text-txt-3">{t("scanStudents.page.cameraHint")}</p>
        </div>
      ) : (
        <>
          <div className={`pointer-events-none absolute inset-[12%] rounded-2xl border-4 shadow-[0_0_0_999px_rgba(0,0,0,0.3)] ${tone}`} />
          <button
            type="button"
            onClick={onToggleSound}
            aria-pressed={soundOn}
            title={soundLabel}
            aria-label={soundLabel}
            className="absolute top-3 right-3 z-10 grid size-11 cursor-pointer place-items-center rounded-full bg-black/55 text-white"
          >
            {soundOn ? <Volume2 size={18} /> : <VolumeX size={18} />}
          </button>
        </>
      )}

      {/* Announced to screen readers as well. */}
      <div aria-live="assertive" className="pointer-events-none absolute inset-x-3 bottom-3 z-10 flex justify-center">
        {scanning && result ? (
          <div key={result.id} className={`flex w-full max-w-sm items-center gap-3 rounded-2xl px-4 py-3 text-white shadow-lg animate-scale-in ${result.status === "error" ? "bg-warn" : "bg-good"}`}>
            <span className="grid size-10 shrink-0 place-items-center rounded-full bg-white/20">
              {result.status === "error" ? <X size={20} /> : <Check size={20} />}
            </span>
            <span className="min-w-0">
              <span className="block text-xs font-semibold text-white/85">
                {t(result.status === "duplicate" ? "scanStudents.page.alreadyRecorded" : result.status === "success" ? "scanStudents.page.recorded" : "scanStudents.page.notRecorded")}
              </span>
              <span className="block truncate text-base font-semibold">{result.label}</span>
            </span>
          </div>
        ) : null}
      </div>
    </div>
  );
}
