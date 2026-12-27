import { Camera, Check, Scan, X } from "@tapizlabs/ui";
import { useNamespace } from "../../../../i18n/useNamespace";
import type { useQrScanner } from "./useQrScanner";

const CORNER = "absolute size-10 border-(--tapiz-accent-light)";
const ACTION = "inline-flex min-h-12 cursor-pointer items-center justify-center gap-2 rounded-[0.625rem] px-6 text-base font-semibold";

/**
 * The camera, filling what is left of the screen. It is dark in both themes, like any camera, and
 * carries its own start, stop and result.
 */
export function ScanViewfinder({ scanner }: { scanner: ReturnType<typeof useQrScanner> }) {
  const { t } = useNamespace("misc");
  const { state, message, videoRef, canvasRef, start, stop } = scanner;
  const done = state === "success" || state === "error";

  return (
    <section data-help="camera" className="relative h-[calc(100dvh-18.5rem)] max-h-144 min-h-80 overflow-hidden rounded-(--tapiz-radius-card) bg-neutral-950 text-white">
      <video ref={videoRef} className={`h-full w-full object-cover ${state === "scanning" ? "" : "invisible"}`} playsInline muted />
      <canvas ref={canvasRef} className="hidden" />

      {!done && (
        <div aria-hidden="true" className="pointer-events-none absolute inset-6">
          <span className={`${CORNER} left-0 top-0 rounded-tl-2xl border-l-4 border-t-4`} />
          <span className={`${CORNER} right-0 top-0 rounded-tr-2xl border-r-4 border-t-4`} />
          <span className={`${CORNER} bottom-0 left-0 rounded-bl-2xl border-b-4 border-l-4`} />
          <span className={`${CORNER} bottom-0 right-0 rounded-br-2xl border-b-4 border-r-4`} />
        </div>
      )}

      {state === "idle" && (
        <div className="absolute inset-0 flex flex-col items-center justify-center gap-4 px-10 text-center">
          <Scan size={44} aria-hidden />
          <p className="text-base font-semibold">{t("scan.camera.inactive")}</p>
          <button type="button" onClick={() => { void start(); }} className={`${ACTION} bg-(--tapiz-accent) text-(--tapiz-on-accent)`}>
            <Camera size={18} aria-hidden />{t("scan.camera.start")}
          </button>
        </div>
      )}

      {state === "scanning" && (
        <button type="button" onClick={stop} className={`${ACTION} absolute bottom-10 left-1/2 -translate-x-1/2 whitespace-nowrap bg-black/70`}>
          <X size={18} aria-hidden />{t("scan.camera.stop")}
        </button>
      )}

      {done && (
        <div role="status" className={`absolute inset-0 flex flex-col items-center justify-center gap-4 px-8 text-center ${state === "success" ? "bg-(--tapiz-accent) text-(--tapiz-on-accent)" : ""}`}>
          <span className={`grid size-20 place-items-center rounded-full ${state === "success" ? "bg-neutral-950 text-(--tapiz-accent-light)" : "bg-white/15"}`}>
            {state === "success" ? <Check size={40} aria-hidden /> : <X size={40} aria-hidden />}
          </span>
          <p className="text-lg font-bold">{message}</p>
          <button type="button" onClick={() => { void start(); }} className={`${ACTION} ${state === "success" ? "bg-neutral-950 text-white" : "bg-(--tapiz-accent) text-(--tapiz-on-accent)"}`}>
            <Camera size={18} aria-hidden />{t(state === "error" ? "scan.camera.retry" : "scan.camera.again")}
          </button>
        </div>
      )}
    </section>
  );
}
