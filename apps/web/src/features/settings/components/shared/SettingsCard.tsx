export function SettingsCard({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  return (
    <div className={`rounded-xl border border-border bg-ink-200 p-4 ${className}`}>
      {children}
    </div>
  );
}
