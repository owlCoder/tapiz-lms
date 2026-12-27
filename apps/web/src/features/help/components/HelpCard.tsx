import { useState, type CSSProperties, type Ref } from "react";
import { useTranslation } from "react-i18next";
import { Check, ChevronLeft, ChevronRight, Rows3, X } from "@tapizlabs/ui";
import type { HelpStep } from "../models/resolveSteps";
import { HelpStepList } from "./HelpStepList";

interface Props {
  ref?: Ref<HTMLElement>;
  steps: readonly HelpStep[];
  index: number;
  style?: CSSProperties;
  onGo: (index: number) => void;
  onClose: () => void;
}

export function HelpCard({ ref, steps, index, style, onGo, onClose }: Props) {
  const { t } = useTranslation("help");
  const [listing, setListing] = useState(false);
  const step = steps[index];
  if (!step) return null;
  const many = steps.length > 1;
  const last = index === steps.length - 1;

  return (
    <section ref={ref} className="help-card" aria-label={t("ui.open")} tabIndex={-1} style={style}>
      <header>
        {many && <span className="help-count">{`${index + 1} / ${steps.length}`}</span>}
        {many && (
          <button type="button" className="help-icon" aria-label={t("ui.list")} title={t("ui.list")} aria-pressed={listing} onClick={() => setListing((now) => !now)}>
            <Rows3 size={16} aria-hidden="true" />
          </button>
        )}
        <button type="button" className="help-icon" aria-label={t("ui.close")} title={t("ui.close")} onClick={onClose}>
          <X size={16} aria-hidden="true" />
        </button>
      </header>
      {listing ? (
        <>
          <h2>{t("ui.list")}</h2>
          <HelpStepList steps={steps} index={index} onPick={(at) => { setListing(false); onGo(at); }} />
        </>
      ) : (
        <>
          <div aria-live="polite">
            <h2>{t(`pages.${step.topic}.title`)}</h2>
            <p>{t(`pages.${step.topic}.body`)}</p>
          </div>
          <footer>
            {index > 0 && (
              <button type="button" className="help-back" onClick={() => onGo(index - 1)}>
                <ChevronLeft size={16} aria-hidden="true" />
                {t("ui.back")}
              </button>
            )}
            <button type="button" className="help-next" onClick={() => (last ? onClose() : onGo(index + 1))}>
              {last ? t("ui.done") : t("ui.next")}
              {last ? <Check size={16} aria-hidden="true" /> : <ChevronRight size={16} aria-hidden="true" />}
            </button>
          </footer>
        </>
      )}
    </section>
  );
}
