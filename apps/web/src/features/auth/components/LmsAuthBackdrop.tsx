export function LmsAuthBackdrop() {
  return (
    <div className="auth-lms-backdrop" aria-hidden="true">
      <div className="auth-lms-pattern">
        {Array.from({ length: 6 }).map((_, index) => (
          <span key={index}><i /><b /><b /></span>
        ))}
      </div>
      <div className="auth-lms-schedule">
        <span /><span /><span /><span />
      </div>
      <div className="auth-lms-progress"><i /><b /><span /></div>
      <div className="auth-lms-edge"><i /><i /><i /></div>
    </div>
  );
}
