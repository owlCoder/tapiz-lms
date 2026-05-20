import { Component, type ErrorInfo, type ReactNode } from "react";
import { useTranslation } from "react-i18next";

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
  const { t } = useTranslation("common");
  return (
    <main className="min-h-screen bg-ink-100 text-txt-1 flex items-center justify-center px-4">
      <section className="w-full max-w-md border border-border bg-ink-200 p-6">
        <p className="font-mono text-[10px] tracking-[.16em] uppercase text-warn">{t("common.errorBoundary.label")}</p>
        <h1 className="mt-2 text-xl font-semibold">{t("common.errorBoundary.title")}</h1>
        <p className="mt-2 text-sm text-txt-3">{t("common.errorBoundary.description")}</p>
        <button
          type="button"
          onClick={() => window.location.reload()}
          className="mt-5 px-4 py-2 text-sm font-semibold bg-primary-300 text-ink-900 hover:bg-primary-200"
        >
          {t("common.errorBoundary.refresh")}
        </button>
      </section>
    </main>
  );
}

