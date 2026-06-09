import { useState } from "react";
import { ChevronDown } from "@tapizlabs/ui";
import { useNamespace } from "../../../../i18n/useNamespace";
import { SectionHeader } from "../primitives/SectionHeader";

type FAQItem = { question: string; answer: string };

export function FAQ() {
  const { t } = useNamespace("landing");
  const items = t("faq.items", { returnObjects: true }) as FAQItem[];
  const [openIndex, setOpenIndex] = useState(0);

  return (
    <section id="faq" className="lp-section lp-faq-section">
      <div className="lp-section-number" aria-hidden="true">04</div>
      <div className="lp-container lp-faq-layout">
        <SectionHeader eyebrow={t("faq.badge")} title={t("faq.headline")} description={t("faq.description")} />
        <div className="lp-faq-list">
          {items.map((item, index) => (
            <article key={item.question} className={openIndex === index ? "is-open" : ""}>
              <button type="button" onClick={() => setOpenIndex((current) => current === index ? -1 : index)}>
                <span>{item.question}</span>
                <ChevronDown size={15} />
              </button>
              <div>
                <p>{item.answer}</p>
              </div>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
