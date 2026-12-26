import { useNamespace } from "../../../../i18n/useNamespace";

const LEVELS = ["weak", "fair", "good", "strong"] as const;
const COLORS = ["bg-warn", "bg-warning", "bg-good/70", "bg-good"];

/** Guidance only: what the server requires is the minimum length. */
export function PasswordStrength({ password }: { password: string }) {
  const { t } = useNamespace("auth");
  if (!password) return null;

  const score = Math.max(1, [password.length >= 8, /[A-Z]/.test(password), /[0-9]/.test(password), /[^A-Za-z0-9]/.test(password)].filter(Boolean).length);

  return (
    <div className="mt-2 flex items-center gap-3">
      <span className="flex flex-1 gap-1" aria-hidden="true">
        {LEVELS.map((level, index) => (
          <i key={level} className={`h-1.5 flex-1 rounded-full ${index < score ? COLORS[score - 1] : "bg-ink-300"}`} />
        ))}
      </span>
      <span className="text-xs font-semibold text-txt-2">{t(`resetPassword.strength.${LEVELS[score - 1]}`)}</span>
    </div>
  );
}
