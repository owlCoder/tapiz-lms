import { useState } from "react";
import { useNamespace } from "../../../../i18n/useNamespace";

export function FAQ() {
  const { t } = useNamespace("landing");
  const [open, setOpen] = useState<number | null>(null);
  const items = t("faq.items", { returnObjects: true }) as Array<{ question: string; answer: string }>;

  return (
    <section id="faq" className="landing-section landing-section-alt px-4 pb-16 pt-8 sm:px-6 sm:pb-24">
      <div className="mx-auto max-w-3xl">
        <div className="mb-12 text-center">
          <span className="landing-eyebrow mb-3">{t("faq.badge")}</span>
          <h2 className="landing-headline text-[clamp(1.6rem,3.5vw,2.6rem)]">
            {t("faq.headline")}
          </h2>
          <p className="landing-copy mx-auto mt-3 max-w-sm text-sm">
            {t("faq.description")}
          </p>
        </div>

        <div className="space-y-2">
          {items.map((item, i) => {
            const isOpen = open === i;
            return (
              <div key={item.question} className={isOpen ? "brutal-card border-[color:var(--landing-text)]" : "brutal-panel"}>
                <button className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left" onClick={() => setOpen(isOpen ? null : i)}>
                  <span className={isOpen ? "text-sm font-extrabold leading-snug text-[color:var(--landing-accent)]" : "text-sm font-extrabold leading-snug text-[color:var(--landing-text)]"}>{item.question}</span>
                  <span className={`flex h-6 w-6 shrink-0 items-center justify-center text-[color:var(--landing-muted)] transition-transform duration-300 ${isOpen ? "rotate-45" : "rotate-0"}`}>
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round">
                      <line x1="12" y1="5" x2="12" y2="19" />
                      <line x1="5" y1="12" x2="19" y2="12" />
                    </svg>
                  </span>
                </button>

                <div className="overflow-hidden transition-[max-height] duration-300" style={{ maxHeight: isOpen ? "300px" : "0px" }}>
                  <p className="px-5 pb-4 text-sm leading-relaxed text-[color:var(--landing-muted)]">{item.answer}</p>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
