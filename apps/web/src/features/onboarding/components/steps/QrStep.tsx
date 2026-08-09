import { useNavigate } from "react-router-dom";
import { useTranslation, Trans } from "react-i18next";
import { CheckCircle, QrCode, Users, Activity, X } from "@tapizlabs/ui";
import { assistantRoutes } from "../../../../app/routing/routeCatalog";

export function QrStep({ onFinish }: { onFinish: () => void }) {
  const navigate = useNavigate();
  const { t } = useTranslation("onboarding");

  return (
    <div className="space-y-5">
      <div className="rounded-xl bg-good/10 border border-good/25 p-5">
        <div className="flex items-center gap-2 mb-3">
          <CheckCircle size={16} className="text-good" />
          <p className="text-sm font-semibold text-good">{t("qr.doneTitle")}</p>
        </div>
        <p className="text-xs text-good leading-relaxed">{t("qr.doneDesc")}</p>
      </div>

      <div className="rounded-xl border border-border p-4">
        <p className="text-xs font-semibold text-txt-1 mb-2">{t("qr.nextTitle")}</p>
        <ul className="space-y-2 text-xs text-txt-2">
          <li className="flex items-start gap-2">
            <QrCode size={13} className="text-primary-300 mt-0.5 shrink-0" />
            <Trans i18nKey="qr.next1" ns="onboarding" components={[<strong />]} />
          </li>
          <li className="flex items-start gap-2">
            <Users size={13} className="text-primary-300 mt-0.5 shrink-0" />
            <Trans i18nKey="qr.next2" ns="onboarding" components={[<strong />]} />
          </li>
          <li className="flex items-start gap-2">
            <Activity size={13} className="text-primary-300 mt-0.5 shrink-0" />
            <Trans i18nKey="qr.next3" ns="onboarding" components={[<strong />]} />
          </li>
        </ul>
      </div>

      <div className="grid grid-cols-2 gap-2">
        <button
          onClick={() => { onFinish(); navigate(assistantRoutes.attendanceQrCode); }}
          className="btn-primary text-sm gap-2"
        >
          <QrCode size={16} />
          {t("qr.showQr")}
        </button>
        <button onClick={onFinish} className="btn-secondary text-sm gap-2">
          <X size={16} /> {t("qr.close")}
        </button>
      </div>
    </div>
  );
}
