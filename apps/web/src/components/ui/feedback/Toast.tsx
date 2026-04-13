import { Check, X } from "../../icons";

interface ToastProps {
  message: string;
  ok: boolean;
}

export function Toast({ message, ok }: ToastProps) {
  return (
    <div
      className={`fixed top-4 right-4 z-50 px-4 py-3 rounded-xl shadow-lg text-sm font-medium flex items-center gap-2 transition-all ${
        ok ? "bg-primary-700 text-white" : "bg-red-600 text-white"
      }`}
    >
      {ok ? (
        <Check size={15} />
      ) : (
        <X size={15} />
      )}
      {message}
    </div>
  );
}
