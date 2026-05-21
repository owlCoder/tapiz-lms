import { useAtom } from "jotai";
import { toastAtom } from "../../../../store/toastAtom";
import { Toast } from "./Toast";

export function ToastProvider() {
  const [toast] = useAtom(toastAtom);
  if (!toast) return null;
  return <Toast message={toast.message} ok={toast.ok} durationMs={toast.durationMs} />;
}
