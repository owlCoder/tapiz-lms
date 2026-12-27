import { LmsMark } from "../shared/components/ui/LmsMark";

/** React twin of the inline splash in index.html (same classes, styles live there). */
export function BootLoadingScreen() {
  return (
    <div className="boot-splash" role="status" aria-live="polite" aria-label="Tapiz LMS se učitava">
      <div className="boot-splash__content">
        <div className="boot-splash__brandrow" aria-hidden="true">
          <LmsMark size={56} className="boot-splash__mark" />
          <span className="boot-splash__word">Tapiz LMS</span>
        </div>
        <div className="boot-splash__bar" aria-hidden="true"><span /><span /><span /><span /><span /></div>
        <p className="boot-splash__label">Učitavanje…</p>
        <p className="boot-splash__owner">Powered by Stative Software Solutions</p>
      </div>
    </div>
  );
}
