import { useNamespace } from "../../../../../i18n/useNamespace";
import type { LegalDialogProps } from "./types";

export function LegalDialog({ title, onClose, children }: LegalDialogProps) {
  const { t } = useNamespace("landing");

  return (
    <div className="fixed inset-0 z-200 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm" onClick={onClose}>
      <div
        className="w-full max-w-2xl max-h-[80vh] flex flex-col overflow-hidden border border-border bg-ink-200 animate-fade-in-up"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="flex items-center justify-between px-6 py-4 shrink-0 border-b border-border">
          <div>
            <div className="text-[10px] font-mono font-bold tracking-widest mb-0.5 text-primary-300">{t("footer.legalPrefix")}</div>
            <h2 className="font-display font-bold text-lg text-txt-1">{title}</h2>
          </div>
          <button onClick={onClose} className="p-2 transition-colors text-txt-4 hover:text-txt-1" type="button">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
              <line x1="18" y1="6" x2="6" y2="18" />
              <line x1="6" y1="6" x2="18" y2="18" />
            </svg>
          </button>
        </div>
        <div className="overflow-y-auto px-6 py-5 flex-1 text-sm leading-relaxed space-y-4 text-txt-3">
          {children}
        </div>
        <div className="px-6 py-4 shrink-0 flex justify-end border-t border-border">
          <button onClick={onClose} className="btn-primary text-sm px-5 py-2" type="button">
            {t("common.understand")}
          </button>
        </div>
      </div>
    </div>
  );
}
