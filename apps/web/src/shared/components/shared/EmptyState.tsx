// Centered placeholder shown when a list or data set is empty.
import { ReactNode } from "react";

interface Props {
  message?: string;
  icon?: ReactNode;
}

export function EmptyState({ message = "Nema podataka.", icon }: Props) {
  return (
    <div className="text-center text-gray-400 py-12 card">
      {icon && <div className="mb-3 opacity-30 flex justify-center">{icon}</div>}
      <p className="text-sm">{message}</p>
    </div>
  );
}
