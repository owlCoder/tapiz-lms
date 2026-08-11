export function BootLoadingScreen() {
  return (
    <div className="boot-splash" role="status" aria-live="polite" aria-label="Tapiz LMS se učitava">
      <div className="boot-splash__ambient" aria-hidden="true">
        <span className="boot-splash__ambient--one" />
        <span className="boot-splash__ambient--two" />
        <span className="boot-splash__ambient--three" />
      </div>
      <div className="boot-splash__content">
        <div className="boot-splash__orbit" aria-hidden="true">
          <span className="boot-splash__orb boot-splash__orb--one" />
          <span className="boot-splash__orb boot-splash__orb--two" />
          <span className="boot-splash__mark">
            <svg viewBox="0 0 48 48" width="54" height="54">
              <path d="M18 8V34H36" fill="none" stroke="currentColor" strokeWidth="9" strokeLinecap="round" strokeLinejoin="round" />
              <path d="M30 14L40 24" fill="none" stroke="currentColor" strokeOpacity=".55" strokeWidth="9" strokeLinecap="round" />
            </svg>
          </span>
        </div>
        <div className="boot-splash__copy">
          <p className="boot-splash__brand">Tapiz <span>LMS</span></p>
          <p className="boot-splash__label">Pripremamo vaš radni prostor</p>
        </div>
        <div className="boot-splash__bar" aria-hidden="true"><span /></div>
      </div>
    </div>
  );
}
