import { useTranslation } from "react-i18next";
import { Button, InfoBanner, X, Maximize } from "@tapizlabs/ui";

interface AttemptLockdownBannerProps {
  isFullscreen: boolean;
  lossCount: number;
  showWarning: boolean;
  onDismissWarning: () => void;
  onEnterFullscreen: () => Promise<void>;
}

/**
 * Student-facing surface of lockdown mode (#41).
 *
 * The tone is deliberate. Leaving the tab is not proof of anything — an incoming call and a
 * notification banner produce the same event as switching to another window — so the copy states
 * what was recorded and who will see it, and never implies wrongdoing. Telling the student plainly
 * is also the point of the feature: a rule nobody knows about deters nobody, and a warning that
 * accuses honest students is how a class learns to distrust the tool.
 *
 * Nothing here can end the attempt. There is no path from this component to a submit.
 *
 * `InfoBanner` takes its copy as `text` rather than children, so the actions sit beside it instead
 * of inside it — the banner's own geometry is not overridden from here.
 */
export function AttemptLockdownBanner({
  isFullscreen,
  lossCount,
  showWarning,
  onDismissWarning,
  onEnterFullscreen,
}: AttemptLockdownBannerProps) {
  const { t } = useTranslation("knowledge");

  // Fullscreen can only be requested from a user gesture, and some browsers (notably iOS Safari)
  // refuse it outright. The attempt still runs and departures are still recorded, so this asks
  // rather than blocks.
  if (!isFullscreen) {
    return (
      <div className="flex flex-wrap items-center gap-2 px-4 pt-3">
        <div className="min-w-0 flex-1">
          <InfoBanner variant="warn" text={t("attempt.lockdown.enterPrompt")} />
        </div>
        <Button icon={<Maximize size={13} />} size="xs" variant="primary" onClick={() => void onEnterFullscreen()}>
          {t("attempt.lockdown.enterAction")}
        </Button>
      </div>
    );
  }

  if (showWarning) {
    return (
      <div className="flex flex-wrap items-center gap-2 px-4 pt-3">
        <div className="min-w-0 flex-1">
          <InfoBanner variant="warn" text={t("attempt.lockdown.recorded", { count: lossCount })} />
        </div>
        <Button icon={<X size={13} />} size="xs" variant="secondary" onClick={onDismissWarning}>
          {t("attempt.lockdown.dismiss")}
        </Button>
      </div>
    );
  }

  return (
    <div className="px-4 pt-3">
      <InfoBanner variant="info" text={t("attempt.lockdown.active")} />
    </div>
  );
}
