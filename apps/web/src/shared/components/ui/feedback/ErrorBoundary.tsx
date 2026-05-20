import { Component, type ErrorInfo, type ReactNode } from "react";
import { useNamespace } from "../../../../i18n/useNamespace";

interface ErrorBoundaryProps {
  children: ReactNode;
  fallback?: ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
}

export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  state: ErrorBoundaryState = { hasError: false };

  static getDerivedStateFromError(): ErrorBoundaryState {
    return { hasError: true };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error("Unhandled UI error", error, info);
  }

  render() {
    if (this.state.hasError) {
      return this.props.fallback ?? <DefaultErrorFallback />;
    }

    return this.props.children;
  }
}

function DefaultErrorFallback() {
  const { t } = useNamespace("common");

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

      {/* Spotlight */}
      <div
        className="absolute pointer-events-none"
        style={{
          top: "20%",
          left: "50%",
          transform: "translateX(-50%)",
          width: 480,
          height: 240,
          background: "radial-gradient(ellipse at center, rgba(255,100,100,0.06) 0%, transparent 70%)",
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
            500
          </div>
          <div
            className="h-0.5 w-full mt-1"
            style={{ background: "linear-gradient(90deg, transparent, var(--color-warn), transparent)", opacity: 0.35 }}
          />
        </div>

        {/* Message */}
        <div className="flex flex-col gap-1.5">
          <p className="text-base font-semibold" style={{ color: "var(--color-txt-1)" }}>
            {t("common.errorBoundary.title")}
          </p>
          <p className="font-mono text-[11px] leading-relaxed" style={{ color: "var(--color-txt-3)" }}>
            {t("common.errorBoundary.description")}
          </p>
        </div>

        {/* Kicker tag */}
        <div
          className="font-mono text-[9px] tracking-[.2em] uppercase px-2 py-1"
          style={{
            color: "var(--color-warn)",
            border: "1px solid rgba(255,180,0,0.2)",
            background: "rgba(255,180,0,0.04)",
          }}
        >
          TAPIZ LMS · {t("common.errorBoundary.label")}
        </div>

        {/* Action */}
        <div className="w-full">
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="btn-primary w-full text-xs py-2.5"
          >
            {t("common.errorBoundary.refresh")} →
          </button>
        </div>
      </div>
    </div>
  );
}

