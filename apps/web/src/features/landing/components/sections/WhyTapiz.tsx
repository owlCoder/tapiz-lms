import { useNamespace } from "../../../../i18n/useNamespace";
import { ValuePill, type CompareValue } from "./ValuePill";

const ROW_VALUES: [CompareValue, CompareValue, CompareValue][] = [
  [true, false, "partial"],
  [true, false, "partial"],
  [true, false, false],
  [true, false, true],
  [true, false, false],
  [true, false, "partial"],
];

const COLUMN_STYLES = [
  {
    header: "bg-[color:var(--landing-text)] text-[color:var(--landing-bg)]",
    cell: "landing-compare-highlight",
    border: "border-[color:var(--landing-border-strong)]",
  },
  {
    header: "bg-[color:var(--landing-surface-strong)] text-[color:var(--landing-muted)]",
    cell: "bg-[color:var(--landing-surface-raised)]",
    border: "border-[color:var(--landing-border)]",
  },
  {
    header: "bg-[color:var(--landing-surface-strong)] text-[color:var(--landing-muted)]",
    cell: "bg-[color:var(--landing-surface-raised)]",
    border: "border-[color:var(--landing-border)]",
  },
] as const;

export function WhyTapiz() {
  const { t } = useNamespace("landing");
  const rows = t("whyTapiz.rows", { returnObjects: true }) as Array<{ label: string; note: string }>;
  const meta = {
    capability: t("whyTapiz.meta.capability"),
    edge: t("whyTapiz.meta.edge"),
    matchScore: t("whyTapiz.meta.matchScore"),
    yesShort: t("whyTapiz.meta.yesShort"),
    partialShort: t("whyTapiz.meta.partialShort"),
    noShort: t("whyTapiz.meta.noShort"),
  };
  const columns = [
    t("whyTapiz.columns.tapiz"),
    t("whyTapiz.columns.old"),
    t("whyTapiz.columns.others"),
  ];
  const scores = columns.map((_, columnIndex) => `${rows.filter((__, rowIndex) => ROW_VALUES[rowIndex]?.[columnIndex] === true).length}/${rows.length}`);

  return (
    <section className="landing-section landing-section-alt px-4 py-16 sm:px-6 sm:py-24">
      <div className="landing-container">
        <div className="mb-10 grid gap-8 lg:grid-cols-[minmax(0,1fr)_380px] lg:items-end">
          <div>
            <div className="landing-eyebrow mb-3">{t("whyTapiz.kicker")}</div>
            <h2 className="landing-headline max-w-3xl text-[clamp(2rem,4.2vw,3.8rem)]">
              {t("whyTapiz.headline")}
            </h2>
            <p className="landing-copy mt-5 max-w-2xl text-base">
              {t("whyTapiz.description")}
            </p>
          </div>

          <div className="landing-compare-table overflow-hidden">
            <div className="grid grid-cols-3 border-b border-[color:var(--landing-border-strong)] bg-[color:var(--landing-surface-strong)]">
              {columns.map((label, index) => (
                <div key={label} className="border-r border-[color:var(--landing-border)] px-3 py-3 text-center last:border-r-0">
                  <div className={index === 0 ? "text-[9px] font-black uppercase tracking-[.2em] text-[color:var(--landing-accent)]" : "text-[9px] font-black uppercase tracking-[.2em] text-[color:var(--landing-muted)]"}>
                    {label}
                  </div>
                </div>
              ))}
            </div>
            <div className="grid grid-cols-3">
              {scores.map((score, index) => (
                <div key={score + index} className={index === 0 ? "landing-compare-highlight border-r border-[color:var(--landing-border)] px-3 py-5 text-center last:border-r-0" : "border-r border-[color:var(--landing-border)] bg-[color:var(--landing-surface-raised)] px-3 py-5 text-center last:border-r-0"}>
                  <div className="font-display text-3xl font-black tracking-[-0.05em] text-[color:var(--landing-text)]">{score}</div>
                  <div className="mt-1 text-[10px] font-black uppercase tracking-[.16em] text-[color:var(--landing-subtle)]">
                    {meta.matchScore}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        <div className="landing-compare-table overflow-hidden">
          <div className="hidden grid-cols-[minmax(0,1.2fr)_minmax(0,.92fr)_128px_128px_128px] border-b border-[color:var(--landing-border-strong)] lg:grid">
            <div className="px-6 py-4 text-[10px] font-black uppercase tracking-[.22em] text-[color:var(--landing-subtle)]">
              {meta.capability}
            </div>
            <div className="px-5 py-4 text-[10px] font-black uppercase tracking-[.22em] text-[color:var(--landing-subtle)]">
              {meta.edge}
            </div>
            {columns.map((label, index) => (
              <div key={label} className={`border-l border-[color:var(--landing-border)] px-3 py-4 text-center text-[10px] font-black uppercase tracking-[.22em] ${COLUMN_STYLES[index].header}`}>
                {label}
              </div>
            ))}
          </div>

          <div className="hidden lg:block">
            {rows.map((row, rowIndex) => {
              const values = ROW_VALUES[rowIndex] ?? [true, false, false];
              return (
                <div key={row.label} className="landing-compare-row grid grid-cols-[minmax(0,1.2fr)_minmax(0,.92fr)_128px_128px_128px] border-t border-[color:var(--landing-border)] first:border-t-0">
                  <div className="px-6 py-5">
                    <div className="text-[15px] font-extrabold text-[color:var(--landing-text)]">{row.label}</div>
                  </div>
                  <div className="px-5 py-5 text-sm leading-6 text-[color:var(--landing-muted)]">
                    {row.note}
                  </div>
                  {values.map((value, index) => (
                    <div key={`${row.label}-${columns[index]}`} className={`flex items-center justify-center border-l px-3 py-5 ${COLUMN_STYLES[index].border} ${COLUMN_STYLES[index].cell}`}>
                      <ValuePill value={value} labels={meta} />
                    </div>
                  ))}
                </div>
              );
            })}
          </div>

          <div className="space-y-3 bg-[color:var(--landing-surface)] p-3 lg:hidden">
            {rows.map((row, rowIndex) => {
              const values = ROW_VALUES[rowIndex] ?? [true, false, false];
              return (
                <div key={row.label} className="brutal-panel p-4">
                  <div className="text-sm font-extrabold text-[color:var(--landing-text)]">{row.label}</div>
                  <div className="mt-1 text-[12px] leading-5 text-[color:var(--landing-muted)]">{row.note}</div>
                  <div className="mt-4 grid grid-cols-1 gap-2 sm:grid-cols-3">
                    {columns.map((label, index) => (
                      <div key={`${row.label}-${label}`} className={`border px-3 py-3 text-center ${COLUMN_STYLES[index].border} ${COLUMN_STYLES[index].cell}`}>
                        <div className={index === 0 ? "mb-2 text-[9px] font-black uppercase tracking-[.16em] text-[color:var(--landing-accent)]" : "mb-2 text-[9px] font-black uppercase tracking-[.16em] text-[color:var(--landing-muted)]"}>
                          {label}
                        </div>
                        <ValuePill value={values[index]} labels={meta} />
                      </div>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <div className="mt-6 flex flex-wrap items-center gap-3 text-[11px] font-black uppercase tracking-[.16em] text-[color:var(--landing-muted)]">
          <span className="landing-token-chip inline-flex items-center gap-2 px-3 py-1.5">
            <span className="h-2 w-2 bg-[color:var(--color-good)]" />
            {t("whyTapiz.legend.yes")}
          </span>
          <span className="landing-token-chip inline-flex items-center gap-2 px-3 py-1.5">
            <span className="h-2 w-2 bg-[color:var(--color-warn)]" />
            {t("whyTapiz.legend.partial")}
          </span>
          <span className="landing-token-chip inline-flex items-center gap-2 px-3 py-1.5">
            <span className="h-2 w-2 bg-[color:var(--landing-subtle)]" />
            {t("whyTapiz.legend.no")}
          </span>
        </div>
      </div>
    </section>
  );
}
