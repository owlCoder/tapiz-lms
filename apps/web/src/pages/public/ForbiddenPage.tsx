import { useNavigate } from "react-router-dom";
import { useNamespace } from "../../i18n/useNamespace";
import { useAuth } from "../../features/auth/hooks/useAuth";

function roleHome(role: string | undefined): string {
  if (role === "assistant") return "/assistant";
  if (role === "super_admin") return "/super-admin";
  if (role === "faculty_manager") return "/faculty-manager";
  if (role === "student") return "/dashboard";
  return "/";
}

export default function ForbiddenPage() {
  const navigate = useNavigate();
  const { t } = useNamespace("misc");
  const { user, isAuthenticated } = useAuth();

  const home = isAuthenticated ? roleHome(user?.role) : "/";

  return (
    <div
      className="fixed inset-0 flex flex-col items-center justify-center px-6 overflow-hidden"
      style={{ background: "var(--color-ink-100)" }}
    >
      {/* Grid bg */}
      <div
        className="absolute inset-0 pointer-events-none"
        style={{
          backgroundImage:
            "linear-gradient(var(--color-border) 1px, transparent 1px), linear-gradient(90deg, var(--color-border) 1px, transparent 1px)",
          backgroundSize: "32px 32px",
          opacity: 0.5,
        }}
      />

      {/* Spotlight — warm tint */}
      <div
        className="absolute pointer-events-none"
        style={{
          top: "20%",
          left: "50%",
          transform: "translateX(-50%)",
          width: 480,
          height: 240,
          background: "radial-gradient(ellipse at center, rgba(255,122,77,0.06) 0%, transparent 70%)",
        }}
      />

      <div
        className="relative z-10 flex flex-col items-center text-center gap-6 max-w-sm w-full"
        style={{ animation: "var(--animate-fade-in-up)" }}
      >
        {/* Code */}
        <div>
          <div
            className="font-mono font-bold leading-none"
            style={{ fontSize: "clamp(72px, 16vw, 120px)", color: "var(--color-border-hi)", letterSpacing: "-0.04em" }}
          >
            {t("forbidden.code")}
          </div>
          <div
            className="h-0.5 w-full mt-1"
            style={{ background: "linear-gradient(90deg, transparent, var(--color-warn), transparent)", opacity: 0.35 }}
          />
        </div>

        {/* Message */}
        <div className="flex flex-col gap-1.5">
          <p className="text-base font-semibold" style={{ color: "var(--color-txt-1)" }}>
            {t("forbidden.title")}
          </p>
          <p className="font-mono text-[11px] leading-relaxed" style={{ color: "var(--color-txt-3)" }}>
            {t("forbidden.subtitle")}
          </p>
        </div>

        {/* Kicker tag */}
        <div
          className="font-mono text-[9px] tracking-[.2em] uppercase px-2 py-1"
          style={{
            color: "var(--color-warn)",
            border: "1px solid rgba(255,122,77,0.25)",
            background: "rgba(255,122,77,0.05)",
          }}
        >
          TAPIZ LMS · {t("forbidden.tag")}
        </div>

        {/* Actions */}
        <div className="flex gap-3 w-full">
          <button onClick={() => navigate(-1)} className="btn-secondary flex-1 text-xs py-2.5">
            ← {t("forbidden.back")}
          </button>
          <button onClick={() => navigate(home, { replace: true })} className="btn-primary flex-1 text-xs py-2.5">
            {t("forbidden.home")} →
          </button>
        </div>
      </div>
    </div>
  );
}
