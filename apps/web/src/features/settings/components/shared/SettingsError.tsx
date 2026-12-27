import { Button, RefreshCw, WarningTriangle } from "@tapizlabs/ui";

interface SettingsErrorProps {
  message: string;
  retryLabel: string;
  onRetry: () => void;
}

export function SettingsError({ message, retryLabel, onRetry }: SettingsErrorProps) {
  return (
    <div className="flex items-center gap-3 py-3" role="alert">
      <WarningTriangle size={18} className="shrink-0 text-warn" />
      <span className="min-w-0 flex-1 text-sm text-txt-2">{message}</span>
      <Button variant="secondary" size="sm" icon={<RefreshCw size={14} />} onClick={onRetry}>{retryLabel}</Button>
    </div>
  );
}
