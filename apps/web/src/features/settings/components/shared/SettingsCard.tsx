export function SettingsCard({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  return (
    <div
      className={className}
      style={{
        background: "var(--color-ink-200)",
        border: "1px solid var(--color-border)",
        padding: 16,
      }}
    >
      {children}
    </div>
  );
}
