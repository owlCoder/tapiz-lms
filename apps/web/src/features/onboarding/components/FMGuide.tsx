import { useTranslation } from "react-i18next";
import { createPortal } from "react-dom";
import { X, Users, ActivityMenu, Layers, Shield, FingerprintIcon } from "../../../shared/components/icons";

interface Props { open: boolean; onClose: () => void; }

export function FMGuide({ open, onClose }: Props) {
  const { t } = useTranslation("onboarding");
  if (!open) return null;

  const SECTIONS = [
    { icon: <Users size={16} />, key: "assistants" },
    { icon: <ActivityMenu size={16} />, key: "students" },
    { icon: <Layers size={16} />, key: "departments" },
    { icon: <Shield size={16} />, key: "security" },
    { icon: <FingerprintIcon size={16} />, key: "settings" },
  ];

  return createPortal(
    <div className="fixed inset-0 z-50 flex items-start justify-center pt-16 px-4" style={{ background: "rgba(0,0,0,0.7)" }}>
      <div className="w-full max-w-lg bg-ink-200 border border-border flex flex-col" style={{ maxHeight: "80vh" }}>
        <div className="flex items-center justify-between px-5 py-4 border-b border-border shrink-0">
          <div>
            <div className="font-mono text-[9px] tracking-[.18em] uppercase text-primary-300 mb-0.5">{t("fmGuide.badge")}</div>
            <div className="font-display font-bold text-sm text-txt-1">{t("fmGuide.title")}</div>
          </div>
          <button onClick={onClose} className="text-txt-4 hover:text-txt-1 bg-none border-none cursor-pointer p-1">
            <X size={18} />
          </button>
        </div>

        <div className="overflow-y-auto p-5 space-y-4">
          <p className="font-mono text-xs text-txt-3 leading-relaxed">
            {t("fmGuide.intro")}
          </p>

          {SECTIONS.map(({ icon, key }) => (
            <div key={key} className="flex gap-3 p-3.5 border border-border bg-ink-300">
              <div className="w-8 h-8 bg-ink-400 border border-border-hi flex items-center justify-center text-primary-300 shrink-0">
                {icon}
              </div>
              <div>
                <div className="font-display font-semibold text-sm text-txt-1 mb-0.5">{t(`fmGuide.sections.${key}.title`)}</div>
                <div className="font-mono text-[11px] text-txt-3 leading-relaxed">{t(`fmGuide.sections.${key}.desc`)}</div>
              </div>
            </div>
          ))}

          <div className="border border-warn/40 bg-warn/5 p-3.5">
            <div className="font-mono text-[10px] tracking-widest uppercase text-warn mb-1">{t("fmGuide.note")}</div>
            <p className="font-mono text-[11px] text-txt-3 leading-relaxed">
              {t("fmGuide.noteText")}
            </p>
          </div>
        </div>

        <div className="px-5 py-3.5 border-t border-border shrink-0">
          <button onClick={onClose} className="btn-secondary w-full text-sm">{t("fmGuide.close")}</button>
        </div>
      </div>
    </div>,
    document.body
  );
}
