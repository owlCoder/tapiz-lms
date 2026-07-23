export function SettingsCard({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  return (
    <div className={`rounded-2xl border border-border/40 bg-ink-200/12 p-4 ${className}`}>
      {children}
    </div>
  );
}
