export function SettingsPageSection({
  title,
  description,
  children,
  danger = false,
}: {
  title: string;
  description?: string;
  children: React.ReactNode;
  danger?: boolean;
}) {
  return (
    <section className="settings-page-section grid gap-5 border-b border-border/45 py-8 first:pt-0 last:border-b-0 last:pb-0 lg:grid-cols-[minmax(12rem,15rem)_minmax(0,1fr)] lg:gap-10">
      <header className="lg:pt-1">
        <h3 className={`font-display text-base font-bold ${danger ? "text-warn" : "text-txt-1"}`}>
          {title}
        </h3>
        {description ? <p className="mt-2 text-sm leading-relaxed text-txt-2">{description}</p> : null}
      </header>
      <div className="min-w-0">{children}</div>
    </section>
  );
}
