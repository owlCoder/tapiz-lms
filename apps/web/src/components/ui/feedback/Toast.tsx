// Auto-dismissing notification banner for success/error feedback.
import { useEffect, useRef, useState } from "react";
import { Check, X } from "../../icons";

// Inject toast-specific CSS once — bypasses the index.css !important overrides
// that remap bg-primary-* to light colors in dark mode (unreadable with white text).
// Light: primary-700 = #0e4c8a (dark navy, white text ✓)
// Dark:  deep navy surface #0e1f3a with sky-blue accent border, white text ✓
// Error: red-600 = #dc2626 both themes ✓
const TOAST_STYLE = `
  .tapiz-toast-ok {
    background-color: #0e4c8a !important;
    color: #ffffff !important;
    border: 1px solid #185fa5;
  }
  .tapiz-toast-err {
    background-color: #d42e2e !important;
    color: #ffffff !important;
    border: 1px solid #b91c1c;
  }
  html.dark .tapiz-toast-ok {
    background-color: #0e1f3a !important;
    color: #e8f0fc !important;
    border: 1px solid #1a3868 !important;
  }
  html.dark .tapiz-toast-err {
    background-color: #280c0c !important;
    color: #fecaca !important;
    border: 1px solid #180810 !important;
  }
  .tapiz-toast-bar-ok  { background: rgba(255,255,255,0.3); }
  .tapiz-toast-bar-err { background: rgba(255,255,255,0.3); }
  html.dark .tapiz-toast-bar-ok  { background: #7cb9f4; opacity: 0.5; }
  html.dark .tapiz-toast-bar-err { background: #f88080; opacity: 0.5; }
`;

let styleInjected = false;
function injectStyle() {
  if (styleInjected) return;
  const el = document.createElement("style");
  el.textContent = TOAST_STYLE;
  document.head.appendChild(el);
  styleInjected = true;
}

interface ToastProps {
  message: string;
  ok: boolean;
  durationMs?: number;
}

export function Toast({ message, ok, durationMs = 5000 }: ToastProps) {
  const [progress, setProgress] = useState(100);
  const [visible, setVisible]   = useState(false);
  const startRef = useRef<number | null>(null);
  const rafRef   = useRef<number | null>(null);

  useEffect(() => { injectStyle(); }, []);

  useEffect(() => {
    const id = requestAnimationFrame(() => setVisible(true));
    return () => cancelAnimationFrame(id);
  }, []);

  useEffect(() => {
    const tick = (now: number) => {
      if (!startRef.current) startRef.current = now;
      const elapsed = now - startRef.current;
      setProgress(Math.max(0, 100 - (elapsed / durationMs) * 100));
      if (elapsed < durationMs) rafRef.current = requestAnimationFrame(tick);
    };
    rafRef.current = requestAnimationFrame(tick);
    return () => { if (rafRef.current) cancelAnimationFrame(rafRef.current); };
  }, [durationMs]);

  const transform = visible
    ? "opacity-100 translate-y-0 scale-100"
    : "opacity-0 translate-y-2 scale-95 sm:translate-y-0 sm:translate-x-4";

  const toastCls = ok ? "tapiz-toast-ok" : "tapiz-toast-err";
  const barCls   = ok ? "tapiz-toast-bar-ok" : "tapiz-toast-bar-err";

  return (
    <div className="fixed z-60 flex justify-center sm:justify-end pointer-events-none
                    bottom-5 left-4 right-4
                    sm:bottom-auto sm:top-5 sm:left-auto sm:right-5">
      <div
        className={`${toastCls} ${transform}
          pointer-events-auto flex items-center gap-2.5 px-4 py-3 rounded-xl shadow-lg
          text-sm font-medium overflow-hidden relative transition-all duration-300
          max-w-sm w-full sm:w-auto sm:max-w-xs`}
      >
        <span
          className="shrink-0 w-5 h-5 rounded-full flex items-center justify-center"
          style={{ background: "rgba(255,255,255,0.15)" }}
        >
          {ok ? <Check size={12} /> : <X size={12} />}
        </span>

        <span className="flex-1 leading-snug">{message}</span>

        <div
          className={`${barCls} absolute bottom-0 left-0 h-0.75 rounded-b-xl transition-none`}
          style={{ width: `${progress}%` }}
        />
      </div>
    </div>
  );
}