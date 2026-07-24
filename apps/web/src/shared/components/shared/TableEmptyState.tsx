import type { ReactNode } from "react";

interface Props {
  icon: ReactNode;
  message: string;
  className?: string;
}

/** Generic compact empty state for a DataTable's `emptyState` slot — same icon+message shape as NoStudentsState, without the student-specific default. */
export function TableEmptyState({ icon, message, className = "py-8" }: Props) {
  return (
    <div className={`flex flex-col items-center justify-center text-center ${className}`}>
      <div className="flex h-10 w-10 items-center justify-center rounded-full mb-2">
        {icon}
      </div>
      <p className="text-sm text-txt-2">{message}</p>
    </div>
  );
}
