import { useState } from "react";
import { Plus } from "@tapizlabs/ui";
import { useNamespace } from "../../../../i18n/useNamespace";
import { SectionHeader } from "../primitives/SectionHeader";

type FAQItem = { question: string; answer: string };

export function FAQSection() {
  const { t } = useNamespace("landing");
  const items = t("faq.items", { returnObjects: true }) as FAQItem[];
  const [openIndex, setOpenIndex] = useState(0);

  return (
    <section id="faq" className="lp-section lp-faq-section">
      <div className="lp-container lp-faq-columns">
        <div className="lp-faq-intro">
          <SectionHeader eyebrow={t("faq.badge")} title={t("faq.headline")} description={t("faq.description")} />
        </div>
        <div className="lp-faq-layout">
          {items.map((item, index) => {
            const isOpen = index === openIndex;
            return (
              <article key={item.question} className={`lp-faq-item ${isOpen ? "is-open" : ""}`}>
                <button
                  type="button"
                  aria-expanded={isOpen}
                  onClick={() => setOpenIndex((current) => (current === index ? -1 : index))}
                >
                  <span>{item.question}</span>
                  <span className="lp-faq-item-icon" aria-hidden="true"><Plus size={14} /></span>
                </button>
                <div className="lp-faq-item-panel">
                  <div>
                    <p>{item.answer}</p>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      </div>
    </section>
  );
}
