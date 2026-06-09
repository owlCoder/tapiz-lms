import { useState } from "react";
import { Activity, FileText, QrCode, Shield } from "@tapizlabs/ui";
import { useNamespace } from "../../../../i18n/useNamespace";
import { SectionHeader } from "../primitives/SectionHeader";

export function AttendanceControlSection() {
  const { t } = useNamespace("landing");
  const sessions = t("attendanceControl.sessions", { returnObjects: true }) as Array<{ name: string; status: string; present: string; rate: number; note: string }>;
  const [active, setActive] = useState(0);
  const session = sessions[active] ?? sessions[0];
  const actions = t("attendanceControl.actions", { returnObjects: true }) as string[];

  return (
    <section className="lp-section lp-attendance-section">
      <div className="lp-container">
        <SectionHeader eyebrow={t("attendanceControl.eyebrow")} title={t("attendanceControl.title")} description={t("attendanceControl.description")} align="center" />
        <div className="lp-attendance-grid">
          <div className="lp-attendance-list">
            {sessions.map((item, index) => (
              <button key={item.name} type="button" className={active === index ? "is-active" : ""} onClick={() => setActive(index)}>
                <span>{item.name}</span>
                <b>{item.status}</b>
              </button>
            ))}
          </div>
          <article className="lp-attendance-console">
            <div className="lp-console-qr"><QrCode size={54} /><span>{t("attendanceControl.qrLabel")}</span></div>
            <div className="lp-console-meter">
              <div><strong>{session.present}</strong><span>{t("attendanceControl.recordedLabel")}</span></div>
              <div><strong>{session.rate}%</strong><span>{t("attendanceControl.attendanceLabel")}</span></div>
            </div>
            <div className="lp-progress-track"><i style={{ width: `${session.rate}%` }} /></div>
            <p>{session.note}</p>
            <div className="lp-console-actions">
              <span><Shield size={15} /> {actions[0]}</span>
              <span><Activity size={15} /> {actions[1]}</span>
              <span><FileText size={15} /> {actions[2]}</span>
            </div>
          </article>
        </div>
      </div>
    </section>
  );
}
