/** React twin of the inline splash in index.html (same classes, styles live there). */
export function BootLoadingScreen() {
  return (
    <div className="boot-splash" role="status" aria-live="polite" aria-label="Tapiz LMS se učitava">
      <div className="boot-splash__panel" aria-hidden="true" />
      <div className="boot-splash__content">
        <div className="boot-splash__brandrow" aria-hidden="true">
          <span className="boot-splash__mark">
            <svg viewBox="0 0 48 48" width="30" height="30">
              <path d="M18 8V34H36" fill="none" stroke="currentColor" strokeWidth="9" strokeLinecap="round" strokeLinejoin="round" />
              <path d="M30 14L40 24" fill="none" stroke="currentColor" strokeOpacity=".55" strokeWidth="9" strokeLinecap="round" />
            </svg>
          </span>
          <span className="boot-splash__word">Tapiz <span>LMS</span></span>
        </div>
        <p className="boot-splash__label">Pripremamo vaš radni prostor</p>
        <div className="boot-splash__bar" aria-hidden="true"><span /></div>
      </div>
    </div>
  );
}
