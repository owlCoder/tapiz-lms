import type { ReactNode } from "react";

interface Props {
  icon: ReactNode;
  label: string;
  /** What stands at the far end: the current value, a chevron, a mark. */
  end?: ReactNode;
  className?: string;
  autoFocus?: boolean;
  onClick: () => void;
}

/** One line of the account popup. */
export function AccountRow({ icon, label, end, className = "", autoFocus, onClick }: Props) {
  return (
    <button type="button" autoFocus={autoFocus} className={`app-account-row ${className}`} onClick={onClick}>
      <span className="app-nav-icon" aria-hidden="true">{icon}</span>
      <span className="truncate">{label}</span>
      {end ? <span className="app-account-end">{end}</span> : null}
    </button>
  );
}
