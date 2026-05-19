import { useState } from "react";
import { useNamespace } from '../../../../i18n/useNamespace';

export function FAQ() {
  const { t } = useNamespace('landing');
  const [open, setOpen] = useState<number | null>(null);
  const items = t("landing.faq.items", { returnObjects: true }) as Array<{ question: string; answer: string }>;

  return (
    <section id="faq" style={{ background: "var(--color-ink-100)" }} className="pb-16 px-4 sm:px-6">
      <div className="max-w-3xl mx-auto">

        <div className="text-center mb-12">
          <span
            className="inline-block text-[11px] font-bold tracking-wider mb-3 px-3 py-1"
            style={{ color: "#534AB7", background: "rgba(83,74,183,0.1)", border: "1px solid rgba(83,74,183,0.25)" }}
          >
            {t("landing.faq.badge")}
          </span>
          <h2
            className="text-[clamp(1.6rem,3.5vw,2.6rem)] font-black tracking-tight leading-tight"
            style={{ color: "var(--color-txt-1)" }}
          >
            {t("landing.faq.headline")}
          </h2>
          <p className="text-sm mt-3 max-w-sm mx-auto" style={{ color: "var(--color-txt-3)" }}>
            {t("landing.faq.description")}
          </p>
        </div>

        <div className="space-y-2">
          {items.map((item, i) => {
            const isOpen = open === i;
            return (
              <div
                key={i}
                className="beam-card relative overflow-hidden"
                style={{
                  background: isOpen ? "var(--color-ink-300)" : "var(--color-ink-200)",
                  border: `1px solid ${isOpen ? "rgba(83,74,183,0.35)" : "var(--color-border)"}`,
                  transition: "background 0.2s, border-color 0.2s",
                }}
              >
                <button
                  className="w-full flex items-center justify-between gap-4 px-5 py-4 text-left"
                  onClick={() => setOpen(isOpen ? null : i)}
                >
                  <span
                    className="text-sm font-semibold leading-snug"
                    style={{ color: isOpen ? "#534AB7" : "var(--color-txt-1)", transition: "color 0.2s" }}
                  >
                    {item.question}
                  </span>
                  <span
                    className="shrink-0 flex items-center justify-center w-6 h-6 transition-transform duration-300"
                    style={{
                      transform: isOpen ? "rotate(45deg)" : "rotate(0deg)",
                      color: isOpen ? "#534AB7" : "var(--color-txt-4)",
                    }}
                  >
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round">
                      <line x1="12" y1="5" x2="12" y2="19" />
                      <line x1="5" y1="12" x2="19" y2="12" />
                    </svg>
                  </span>
                </button>

                <div
                  style={{
                    maxHeight: isOpen ? "300px" : "0px",
                    overflow: "hidden",
                    transition: "max-height 0.35s cubic-bezier(0.4,0,0.2,1)",
                  }}
                >
                  <p className="px-5 pb-4 text-sm leading-relaxed" style={{ color: "var(--color-txt-3)" }}>
                    {item.answer}
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
