export function SettingsCard({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  return (
    <section className={`border-t border-border py-7 first:border-t-0 first:pt-0 ${className}`}>
      {children}
    </section>
  );
}
