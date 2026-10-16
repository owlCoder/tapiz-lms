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

  // Monochrome initials tile: interface chrome carries no accent color.
  const background = "var(--tapiz-bg-surface-muted)";
  const textColor = "var(--color-txt-1)";
  const ring = "var(--color-txt-1)";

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
