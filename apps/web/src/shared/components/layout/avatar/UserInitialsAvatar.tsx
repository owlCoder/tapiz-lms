// Square brutalist avatar — flat ink surface, accent initial, design-token colors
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
  const fontSize = { sm: 11, md: 14, lg: 16 }[size];

  // Deterministic accent pick: cyan or lime based on name hash
  const nameKey = (firstName ?? "") + (lastName ?? "");
  let hash = 0;
  for (let i = 0; i < nameKey.length; i++) {
    hash = (nameKey.charCodeAt(i) + ((hash << 5) - hash)) | 0;
  }
  const useLime = Math.abs(hash) % 3 === 0;
  const accent = useLime ? "var(--color-signal-400)" : "var(--color-primary-300)";
  const accentText = useLime ? "var(--color-ink-000)" : "var(--color-ink-000)";

  return (
    <div
      style={{
        width: dims,
        height: dims,
        background: accent,
        display: "grid",
        placeItems: "center",
        fontFamily: "var(--font-display)",
        fontWeight: 700,
        fontSize,
        color: accentText,
        flexShrink: 0,
        userSelect: "none",
      }}
      title={`${firstName || ""} ${lastName || ""}`.trim() || t("shared.userFallback")}
    >
      {initials || "?"}
    </div>
  );
};
