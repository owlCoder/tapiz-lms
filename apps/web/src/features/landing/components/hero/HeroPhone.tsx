import { FileText, QrCode } from "@tapizlabs/ui";
import { useNamespace } from "../../../../i18n/useNamespace";
import { EcosystemLogoMark } from "../../../../shared/components/ui/EcosystemLogoMark";

/** A drawn (not screenshotted) phone showing today's classes, so it stays crisp and translated. */
export function HeroPhone() {
  const { t } = useNamespace("landing");

  return (
    <div className="lp-phone" aria-hidden="true">
      <div className="lp-phone-notch" />
      <div className="lp-phone-screen">
        <div className="lp-phone-bar">
          <span>08:12</span>
          <i />
        </div>

        <div className="lp-phone-head">
          <span className="lp-phone-logo"><EcosystemLogoMark variant="lms" size={14} tone="mono" /></span>
          <strong>{t("hero.visual.phoneTitle")}</strong>
        </div>

        <div className="lp-phone-class is-live">
          <span className="lp-phone-time">08:15</span>
          <span className="lp-phone-class-body">
            <b>{t("hero.visual.phoneLecture")}</b>
            <small>A2</small>
          </span>
        </div>

        <div className="lp-phone-attendance">
          <span className="lp-phone-qr"><QrCode size={22} /></span>
          <span className="lp-phone-attendance-body">
            <b>61 / 64 <small>{t("hero.visual.phonePresent")}</small></b>
            <span className="lp-phone-meter"><i /></span>
          </span>
        </div>

        <div className="lp-phone-class">
          <span className="lp-phone-time">10:00</span>
          <span className="lp-phone-class-body">
            <b>{t("hero.visual.phoneLab")}</b>
            <small>L3</small>
          </span>
        </div>

        <div className="lp-phone-cta">{t("hero.visual.phoneScan")}</div>

        <div className="lp-phone-files">
          <span><FileText size={13} />{t("hero.visual.phoneLecture")} 05.pdf</span>
          <span><FileText size={13} />{t("hero.visual.phoneLab")} 04.pdf</span>
        </div>
      </div>
    </div>
  );
}
