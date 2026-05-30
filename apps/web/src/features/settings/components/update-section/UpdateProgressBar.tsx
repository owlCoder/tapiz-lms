import type { UpdateProgressBarProps } from "./types";

export function UpdateProgressBar({ progress }: UpdateProgressBarProps) {
  return (
    <div className="relative mb-5 h-0.5 w-full overflow-hidden bg-ink-400">
      <div className="absolute inset-y-0 left-0 bg-primary-300 transition-[width] duration-75 ease-linear" style={{ width: `${progress}%` }} />
    </div>
  );
}
