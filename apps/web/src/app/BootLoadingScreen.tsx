import { LmsMark } from "../shared/components/ui/LmsMark";

/** React twin of the inline splash in index.html (same classes, styles live there). */
export function BootLoadingScreen() {
  return (
    <div className="boot-splash" role="status" aria-live="polite" aria-label="Tapiz LMS se učitava">
      <div className="boot-splash__panel" aria-hidden="true" />
      <div className="boot-splash__content">
        <div className="boot-splash__brandrow" aria-hidden="true">
          <LmsMark size={64} className="boot-splash__mark" />
          <span className="boot-splash__word">Tapiz LMS</span>
        </div>
        <p className="boot-splash__label">Pripremamo vaš radni prostor</p>
        <div className="boot-splash__bar" aria-hidden="true"><span /></div>
      </div>
    </div>
  );
}
