// App logo — Grid Brutalism variant
import { Link } from "react-router-dom";
import { LogoMark } from "@tapizlabs/ui";

declare const __APP_VERSION__: string;

export const LogoSection = () => {
  return (
    <Link to="/login" style={{ display: "flex", alignItems: "center", gap: 10, textDecoration: "none" }}>
      <LogoMark />
      <span style={{ fontFamily: "var(--font-display)", fontWeight: 700, fontSize: 16, color: "var(--color-txt-1)", letterSpacing: "-0.02em" }}>
        Tapiz
      </span>
      <span style={{
        fontFamily: "var(--font-mono)",
        fontSize: 9,
        letterSpacing: "0.12em",
        padding: "2px 6px",
        border: "1px solid var(--color-primary-500)",
        color: "var(--color-primary-500)",
        textTransform: "uppercase",
      }}>
        {__APP_VERSION__}
      </span>
    </Link>
  );
};
