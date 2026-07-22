import { useState } from "react";
import { useNamespace } from "../../../../i18n/useNamespace";
import { SectionHeader } from "../primitives/SectionHeader";
import { HandDrawnMark } from "../primitives/HandDrawnMark";
import { ThematicBgGlyphs } from "../primitives/ThematicGlyphs";

type FAQItem = { question: string; answer: string };

export function FAQSection() {
  const { t } = useNamespace("landing");
  const items = t("faq.items", { returnObjects: true }) as FAQItem[];
  const [activeIndex, setActiveIndex] = useState(0);
  const active = items[activeIndex];

  return (
    <section id="faq" className="lp-section lp-faq-section">
      <HandDrawnMark variant="swoosh" className="lp-section-mark lp-faq-mark" rotation={-12} />
      <ThematicBgGlyphs sectionClass="lp-faq" />
      <div className="lp-container">
        <SectionHeader eyebrow={t("faq.badge")} title={t("faq.headline")} description={t("faq.description")} />
        <div className="lp-faq-reader">
          <nav className="lp-faq-index" aria-label={t("faq.headline")}>
            <ol>
              {items.map((item, index) => (
                <li key={item.question}>
                  <button
                    type="button"
                    aria-current={index === activeIndex}
                    onClick={() => setActiveIndex(index)}
                  >
                    <span className="lp-faq-index-number">{String(index + 1).padStart(2, "0")}</span>
                    <span>{item.question}</span>
                  </button>
                </li>
              ))}
            </ol>
          </nav>
          <article className="lp-faq-answer" key={activeIndex}>
            <p className="lp-faq-answer-question">{active.question}</p>
            <p className="lp-faq-answer-body">{active.answer}</p>
          </article>
        </div>
      </div>
    </section>
  );
}
