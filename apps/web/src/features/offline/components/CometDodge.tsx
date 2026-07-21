import { useRef } from "react";
import { Trophy, Zap } from "@tapizlabs/ui";
import { useTranslation } from "react-i18next";
import { useCometDodge } from "../hooks/useCometDodge";

/**
 * "Comet Dodge" - a tiny canvas game (ship dodges falling meteors, score is
 * seconds survived) reused wherever the app blocks the user with a full-screen
 * gate and nothing else to do: offline (no connection) and maintenance (server
 * upgrade in progress). Purely client-side, no persistence beyond the session.
 */
export function CometDodge() {
  const { t } = useTranslation("misc");
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const { score, best, isRunning, isGameOver, start } = useCometDodge(canvasRef);

  return (
    <div className="relative mx-auto aspect-3/4 max-h-[58vh] w-full max-w-[min(20rem,44vh)] rounded-2xl border border-border bg-ink-200/70 backdrop-blur-sm overflow-hidden">
      <canvas ref={canvasRef} className="absolute inset-0 h-full w-full touch-none" />

      <div className="absolute top-3 left-3 flex items-center gap-1.5 text-txt-1 text-sm font-bold">
        <Zap size={14} className="text-primary-300" aria-hidden="true" />
        {score}
      </div>
      {best > 0 && (
        <div className="absolute top-3 right-3 flex items-center gap-1.5 text-txt-3 text-xs font-semibold">
          <Trophy size={13} aria-hidden="true" />
          {best}
        </div>
      )}

      {!isRunning && (
        <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 bg-ink-000/60 px-6 text-center">
          {isGameOver && <p className="text-txt-1 text-sm font-semibold">{t("offline.game.over", { score })}</p>}
          <button type="button" onClick={start} className="btn-primary px-5 py-2 text-sm">
            {isGameOver ? t("offline.game.retry") : t("offline.game.start")}
          </button>
          <p className="text-txt-3 text-xs">{t("offline.game.hint")}</p>
        </div>
      )}
    </div>
  );
}
