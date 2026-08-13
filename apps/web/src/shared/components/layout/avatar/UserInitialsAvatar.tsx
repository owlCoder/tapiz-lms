// Rounded avatar - soft accent chip (accent-soft bg + accent text + inset ring)
// for balanced contrast on both themes.
import { useNamespace } from "../../../../i18n/useNamespace";

export const UserInitialsAvatar = ({
  firstName,
  lastName,
  size = "sm",
}: {
  firstName?: string;
  lastName?: string;
  size?: "sm" | "md" | "lg";
}) => {
  const { t } = useNamespace("misc");
  const initials = `${firstName?.charAt(0) || ""}${lastName?.charAt(0) || ""}`.toUpperCase();

  const dims = { sm: 28, md: 40, lg: 48 }[size];
  // rem, not px: the accessibility font-scale setting changes the root font size, which a px
  // literal ignores. The avatar box keeps fixed pixel dimensions because it sits in fixed
  // layout slots, but the initials inside it scale with the rest of the interface.
  const fontSize = { sm: "0.6875rem", md: "0.875rem", lg: "1rem" }[size];

  const nameKey = (firstName ?? "") + (lastName ?? "");
  let hash = 0;
  for (let i = 0; i < nameKey.length; i++) {
    hash = (nameKey.charCodeAt(i) + ((hash << 5) - hash)) | 0;
  }
  const useSignal = Math.abs(hash) % 3 === 0;
  // Prigušena akcentna pozadina (accent-soft / signal-soft) + akcentna slova i
  // inset akcentni ring - usklađeno sa DESIGN.md icon-chip jezikom. Izbegava
  // puni jaki akcenat koji je presvetao na tamnoj temi.
  const background = useSignal ? "var(--tapiz-signal-soft)" : "var(--tapiz-accent-soft)";
  const textColor = useSignal ? "var(--color-signal-500)" : "var(--color-primary-300)";
  const ring = useSignal ? "var(--color-signal-400)" : "var(--color-primary-300)";

  return (
    <div
      style={{
        width: dims,
        height: dims,
        borderRadius: "var(--radius-md, 8px)",
        background,
        boxShadow: `inset 0 0 0 1px color-mix(in srgb, ${ring} 35%, transparent)`,
        display: "grid",
        placeItems: "center",
        fontFamily: "var(--font-display)",
        fontWeight: 700,
        fontSize,
        color: textColor,
        flexShrink: 0,
        userSelect: "none",
      }}
      title={`${firstName || ""} ${lastName || ""}`.trim() || t("shared.userFallback")}
    >
      {initials || "?"}
    </div>
  );
};
