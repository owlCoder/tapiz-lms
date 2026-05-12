// App logo — Grid Brutalism variant
import { Link } from "react-router-dom";

declare const __APP_VERSION__: string;

export const LogoSection = () => {
  return (
    <Link to="/login" style={{ display: "flex", alignItems: "center", gap: 10, textDecoration: "none" }}>
      <div style={{
        width: 28,
        height: 28,
        background: "var(--color-primary-300)",
        display: "grid",
        placeItems: "center",
        color: "#000",
        fontFamily: "var(--font-display)",
        fontWeight: 700,
        fontSize: 15,
        boxShadow: "2px 2px 0 0 var(--color-signal-400)",
        flexShrink: 0,
      }}>T</div>
      <span style={{ fontFamily: "var(--font-display)", fontWeight: 700, fontSize: 16, color: "var(--color-txt-1)", letterSpacing: "-0.02em" }}>
        TAPIZ
      </span>
      <span style={{
        fontFamily: "var(--font-mono)",
        fontSize: 9,
        letterSpacing: "0.12em",
        padding: "2px 6px",
        border: "1px solid var(--color-border-hi)",
        color: "var(--color-txt-4)",
        textTransform: "uppercase",
      }}>
        {__APP_VERSION__}
      </span>
    </Link>
  );
};
