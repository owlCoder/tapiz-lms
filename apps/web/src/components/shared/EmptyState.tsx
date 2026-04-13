import { ReactNode } from "react";
import { Spinner } from "../ui/feedback/Spinner";

interface Props {
  loading?: boolean;
  message?: string;
  icon?: ReactNode;
}

export function EmptyState({ loading, message = "Nema podataka.", icon }: Props) {
  return (
    <div className="text-center text-gray-400 py-12 card">
      {loading ? (
        <>
          <Spinner className="mx-auto mb-2" />
          <p className="text-sm">Učitavanje...</p>
        </>
      ) : (
        <>
          {icon && <div className="mb-3 opacity-30 flex justify-center">{icon}</div>}
          <p className="text-sm">{message}</p>
        </>
      )}
    </div>
  );
}
