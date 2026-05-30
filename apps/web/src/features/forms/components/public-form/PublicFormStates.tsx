import { Alert, Check, Clock } from "../../../../shared/components/icons";
import { Skeleton } from "../../../../shared/components/ui/skeleton/Skeleton";
import { formatPublicFormDateTime } from "./utils";
import type { PublicFormStatus } from "./types";

type PublicFormLoadingProps = {
  skeletonRows?: number;
};

export function PublicFormLoading({ skeletonRows = 3 }: PublicFormLoadingProps) {
  return (
    <div className="min-h-screen bg-gray-50 px-4 py-10">
      <div className="mx-auto max-w-xl space-y-4">
        <div className="overflow-hidden rounded-2xl border border-gray-100 bg-white shadow-sm">
          <div className="h-2 rounded-none skeleton" />
          <div className="space-y-3 px-6 py-5">
            <div className="flex items-center gap-3">
              <Skeleton className="h-9 w-9 shrink-0 rounded-xl" />
              <Skeleton className="h-3 w-24" />
            </div>
            <Skeleton className="h-6 w-3/4" />
            <Skeleton className="h-4 w-full" />
            <Skeleton className="h-4 w-2/3" />
          </div>
        </div>
        {Array.from({ length: skeletonRows }).map((_, index) => (
          <div key={index} className="space-y-3 rounded-2xl border border-gray-100 bg-white px-6 py-5 shadow-sm">
            <Skeleton className="h-4 w-1/2" />
            <Skeleton className="h-10 w-full rounded-lg" />
          </div>
        ))}
        <Skeleton className="h-11 w-full rounded-xl" />
      </div>
    </div>
  );
}

type PublicFormUnavailableProps = {
  title: string;
  message: string;
  variant?: "error" | "warning" | "success";
  openAt?: string;
  status?: PublicFormStatus;
};

export function PublicFormUnavailable({ title, message, variant = "error", openAt, status }: PublicFormUnavailableProps) {
  const Icon = variant === "success" ? Check : variant === "warning" ? Clock : Alert;
  const iconClass = variant === "success" ? "text-emerald-500" : variant === "warning" ? "text-amber-500" : "text-red-800";
  const boxClass = variant === "warning" ? "bg-amber-100" : "";

  return (
    <div className="flex min-h-screen items-center justify-center bg-gray-50 px-4">
      <div className="text-center" style={variant === "success" ? { animation: "var(--animate-scale-in)" } : undefined}>
        <div className={`mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-2xl ${boxClass}`}>
          <Icon size={variant === "warning" ? 28 : 64} className={iconClass} />
        </div>
        <h1 className="mb-2 text-xl font-bold text-gray-900">{title}</h1>
        {status === "not-yet-open" && openAt ? (
          <p className="text-sm text-gray-500">
            {message} <span className="font-semibold text-gray-700">{formatPublicFormDateTime(openAt)}</span>
          </p>
        ) : (
          <p className="text-sm text-gray-400">{message}</p>
        )}
      </div>
    </div>
  );
}
