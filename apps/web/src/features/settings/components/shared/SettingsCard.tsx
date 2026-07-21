export function SettingsCard({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  return (
    <div className={`rounded-2xl border border-border/55 bg-ink-200/72 p-4 shadow-[0_16px_40px_rgba(0,0,0,0.06)] sm:p-5 ${className}`}>
      {children}
    </div>
  );
}
