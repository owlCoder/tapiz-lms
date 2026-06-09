// Square brutalist avatar — softened accent for better theme balance.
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

  const nameKey = (firstName ?? "") + (lastName ?? "");
  let hash = 0;
  for (let i = 0; i < nameKey.length; i++) {
    hash = (nameKey.charCodeAt(i) + ((hash << 5) - hash)) | 0;
  }
  const useSignal = Math.abs(hash) % 3 === 0;
  const background = useSignal
    ? "color-mix(in srgb, var(--color-signal-400) 14%, var(--color-ink-100))"
    : "color-mix(in srgb, var(--color-primary-300) 14%, var(--color-ink-100))";
  const textColor = useSignal ? "var(--color-signal-400)" : "var(--color-primary-300)";

  return (
    <div
      style={{
        width: dims,
        height: dims,
        background,
        border: "1px solid var(--color-border)",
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
