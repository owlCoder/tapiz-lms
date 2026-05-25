import { useNamespace } from "../i18n/useNamespace";

export function PasswordStrength({ password }: { password: string }) {
  const { t } = useNamespace("auth");
  const checks = [
    password.length >= 8,
    /[A-Z]/.test(password),
    /[0-9]/.test(password),
    /[^A-Za-z0-9]/.test(password),
  ];
  const score = checks.filter(Boolean).length;
  const colors = ["bg-red-400", "bg-orange-400", "bg-yellow-400", "bg-green-400"];
  const labels = [
    t("resetPassword.strength.weak", "Weak"),
    t("resetPassword.strength.fair", "Fair"),
    t("resetPassword.strength.good", "Good"),
    t("resetPassword.strength.strong", "Strong"),
  ];

  if (!password) return null;

  return (
    <div className="mt-2">
      <div className="flex gap-1">
        {[0, 1, 2, 3].map((i) => (
          <div
            key={i}
            className={`h-1 flex-1 rounded-full transition-all duration-300 ${i < score ? colors[score - 1] : "bg-gray-200"}`}
          />
        ))}
      </div>
      <p className="text-xs text-gray-400 mt-1">{score > 0 ? labels[score - 1] : ""}</p>
    </div>
  );
}
