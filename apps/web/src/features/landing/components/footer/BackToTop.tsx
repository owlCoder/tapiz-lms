import { useState, useEffect } from "react";
import { useTranslation } from "react-i18next";

export function BackToTop() {
  const { t } = useTranslation("common");
  const [visible, setVisible] = useState(false);
  const [hovered, setHovered] = useState(false);

  useEffect(() => {
    const onScroll = () => setVisible(window.scrollY > 400);
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const scrollToTop = () => window.scrollTo({ top: 0, behavior: "smooth" });

  return (
    <button
      onClick={scrollToTop}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      aria-label={t("backToTop")}
      style={{
        position: "fixed",
        bottom: "28px",
        right: "28px",
        zIndex: 999,
        width: "44px",
        height: "44px",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        background: hovered ? "var(--color-primary-300)" : "var(--color-ink-300)",
        border: `1px solid ${hovered ? "var(--color-primary-300)" : "var(--color-border-hi)"}`,
        color: hovered ? "var(--color-ink-000)" : "var(--color-txt-2)",
        cursor: "pointer",
        opacity: visible ? 1 : 0,
        transform: visible ? "translateY(0) scale(1)" : "translateY(16px) scale(0.85)",
        pointerEvents: visible ? "auto" : "none",
        transition: "opacity 0.3s cubic-bezier(0.4,0,0.2,1), transform 0.3s cubic-bezier(0.4,0,0.2,1), background 0.18s, border-color 0.18s, color 0.18s",
        boxShadow: hovered ? "0 8px 24px rgba(0,0,0,0.35)" : "0 4px 12px rgba(0,0,0,0.2)",
      }}
    >
      <svg
        width="16"
        height="16"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2.5"
        strokeLinecap="round"
        strokeLinejoin="round"
        style={{
          transform: hovered ? "translateY(-1px)" : "translateY(0)",
          transition: "transform 0.18s",
        }}
      >
        <polyline points="18 15 12 9 6 15" />
      </svg>
    </button>
  );
}
