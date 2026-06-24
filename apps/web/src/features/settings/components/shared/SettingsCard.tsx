export function SettingsCard({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  return (
    <div className={`rounded-xl border border-border border-t-2 border-t-primary-300 bg-ink-200 p-4 ${className}`}>
      {children}
    </div>
  );
}
