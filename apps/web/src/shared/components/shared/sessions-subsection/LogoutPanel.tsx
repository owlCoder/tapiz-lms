import { CheckCircle, LogOut, X } from "../../icons";
import { Button } from "../../ui/forms/Button";
import type { LogoutState, TranslationFn } from "./types";

type LogoutPanelProps = {
  logoutState: LogoutState;
  t: TranslationFn;
  onBack: () => void;
  onLogout: () => void;
};

export function LogoutPanel({ logoutState, t, onBack, onLogout }: LogoutPanelProps) {
  return (
    <div>
      <div className="mb-4 flex items-start gap-3">
        <div className="grid h-9 w-9 shrink-0 place-items-center border border-warn/30 bg-warn/10 text-warn">
          <LogOut size={18} />
        </div>
        <div>
          <div className="mb-0.5 text-[13px] font-semibold text-txt-1">{t("shared.logoutTitle")}</div>
          <div className="font-mono text-[10px] leading-normal text-txt-3">{t("shared.logoutDesc")}</div>
        </div>
      </div>

      {logoutState === "done" ? (
        <div className="flex items-center gap-2 font-mono text-[11px] text-good">
          <CheckCircle size={14} /> {t("shared.logoutInProgress")}
        </div>
      ) : (
        <div className="flex gap-2">
          <Button variant="secondary" fullWidth icon={<X size={16} />} onClick={onBack}>
            {t("shared.logoutCancel")}
          </Button>
          {logoutState === "confirming" ? (
            <Button variant="danger" fullWidth onClick={onLogout}>
              <LogOut size={16} /> {t("shared.logoutConfirm")}
            </Button>
          ) : (
            <Button variant="danger" fullWidth icon={<LogOut size={16} />} onClick={onLogout} loading={logoutState === "loading"}>
              {t("shared.logout")}
            </Button>
          )}
        </div>
      )}
    </div>
  );
}
