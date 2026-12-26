import type { ReactNode } from "react";

interface AuthFieldProps {
  id: string;
  label: string;
  /** Drawn inside the control, on its left. */
  icon: ReactNode;
  /** The control; it takes `id` and the `input-field` class. */
  children: ReactNode;
  /** Small text after the label, such as "optional". */
  note?: string;
  /** Sits opposite the label, such as the forgotten-password link. */
  labelAside?: ReactNode;
  /** A button inside the control, on its right. */
  action?: ReactNode;
  /** Sits under the control: a hint, an error, the strength meter. */
  footer?: ReactNode;
}

export function AuthField({ id, label, icon, children, note, labelAside, action, footer }: AuthFieldProps) {
  return (
    <div className="min-w-0">
      <div className="auth-label-row">
        <label htmlFor={id} className="auth-label">
          {label}
          {note && <span className="font-normal text-txt-3"> ({note})</span>}
        </label>
        {labelAside}
      </div>
      <div className={`auth-field ${action ? "has-action" : ""}`}>
        {icon}
        {children}
        {action}
      </div>
      {footer}
    </div>
  );
}
