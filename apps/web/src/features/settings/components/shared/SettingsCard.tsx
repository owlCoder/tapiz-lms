export function SettingsCard({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  return (
    <div
      className={`border border-border border-t-2 border-t-primary-300 bg-ink-200 p-4 ${className}`}
      style={{
        boxShadow: "0 1px 0 rgba(0,0,0,0.02)",
      }}
    >
      {children}
    </div>
  );
}
