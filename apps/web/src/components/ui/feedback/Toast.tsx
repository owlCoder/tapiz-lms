// Auto-dismissing notification banner for success/error feedback.
import { Check, X } from "../../icons";

interface ToastProps {
  message: string;
  ok: boolean;
}

export function Toast({ message, ok }: ToastProps) {
  return (
    <div
      className={`fixed top-7 right-4 z-50 px-4 py-3 rounded-xl shadow-lg text-sm font-medium flex items-center gap-2 animate-slide-in-right ${
        ok ? "bg-primary-700/90 text-white" : "bg-red-600 text-white"
      }`}
    >
      {ok ? <Check size={15} /> : <X size={15} />}
      {message}
    </div>
  );
}
