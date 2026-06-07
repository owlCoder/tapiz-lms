import { useNamespace } from "../../../../i18n/useNamespace";

type CompareValue = boolean | "partial";

const ROW_VALUES: [CompareValue, CompareValue, CompareValue][] = [
  [true, false, "partial"],
  [true, false, "partial"],
  [true, false, false],
  [true, false, true],
  [true, false, false],
  [true, false, "partial"],
];

const COLUMN_ACCENTS = [
  {
    surface: "linear-gradient(180deg, color-mix(in srgb, var(--color-primary-300) 14%, var(--color-ink-200)) 0%, var(--color-ink-200) 100%)",
    border: "color-mix(in srgb, var(--color-primary-300) 35%, var(--color-border))",
    text: "var(--color-primary-300)",
  },
  {
    surface: "var(--color-ink-300)",
    border: "var(--color-border)",
    text: "var(--color-txt-3)",
  },
  {
    surface: "var(--color-ink-300)",
    border: "var(--color-border)",
    text: "var(--color-txt-3)",
  },
] as const;

function ValuePill({
  value,
  labels,
}: {
  value: CompareValue;
  labels: { yesShort: string; partialShort: string; noShort: string };
}) {
  if (value === true) {
    return (
      <span
        className="inline-flex min-w-11 items-center justify-center border px-2.5 py-1 text-[10px] font-mono font-bold uppercase tracking-[.18em]"
        style={{
          color: "#7FF2C5",
          borderColor: "rgba(127, 242, 197, 0.35)",
          background: "rgba(29, 158, 117, 0.14)",
        }}
      >
        {labels.yesShort}
      </span>
    );
  }

  if (value === "partial") {
    return (
      <span
        className="inline-flex min-w-11 items-center justify-center border px-2.5 py-1 text-[10px] font-mono font-bold uppercase tracking-[.18em]"
        style={{
          color: "#FFD27B",
          borderColor: "rgba(255, 210, 123, 0.28)",
          background: "rgba(186, 117, 23, 0.14)",
        }}
      >
        {labels.partialShort}
      </span>
    );
  }

  return (
    <span
      className="inline-flex min-w-11 items-center justify-center border px-2.5 py-1 text-[10px] font-mono font-bold uppercase tracking-[.18em]"
      style={{
        color: "var(--color-txt-4)",
        borderColor: "var(--color-border)",
        background: "rgba(255,255,255,0.02)",
      }}
    >
      {labels.noShort}
    </span>
  );
}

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

  return (
    <section
      className="relative overflow-hidden px-4 py-14 sm:px-6 sm:py-20"
      style={{
        background:
          "radial-gradient(circle at top left, color-mix(in srgb, var(--color-primary-300) 10%, transparent) 0%, transparent 36%), var(--color-ink-100)",
      }}
    >
      <div className="mx-auto max-w-6xl">
        <div className="mb-10 grid gap-6 lg:grid-cols-[minmax(0,1fr)_320px] lg:items-end">
          <div>
            <div className="kicker mb-3 text-primary-300">{t("whyTapiz.kicker")}</div>
            <h2 className="font-display text-[clamp(1.9rem,4vw,3.2rem)] font-bold leading-[0.96] tracking-[-0.04em] text-txt-1">
              {t("whyTapiz.headline")}
            </h2>
            <p className="mt-4 max-w-2xl text-sm leading-6 text-txt-3 sm:text-[15px]">
              {t("whyTapiz.description")}
            </p>
          </div>

          <div
            className="grid gap-px border"
            style={{
              borderColor: "color-mix(in srgb, var(--color-primary-300) 22%, var(--color-border))",
              background: "color-mix(in srgb, var(--color-primary-300) 12%, var(--color-border))",
            }}
          >
            <div className="grid grid-cols-3 gap-px">
              {columns.map((label, index) => (
                <div
                  key={label}
                  className="px-3 py-3 text-center"
                  style={{
                    background: index === 0
                      ? "color-mix(in srgb, var(--color-primary-300) 14%, var(--color-ink-200))"
                      : "var(--color-ink-200)",
                  }}
                >
                  <div
                    className="text-[9px] font-mono font-bold uppercase tracking-[.22em]"
                    style={{ color: index === 0 ? "var(--color-primary-300)" : "var(--color-txt-4)" }}
                  >
                    {label}
                  </div>
                </div>
              ))}
            </div>
            <div className="grid grid-cols-3 gap-px">
              {[
                `${rows.filter((_, i) => ROW_VALUES[i]?.[0] === true).length}/${rows.length}`,
                `${rows.filter((_, i) => ROW_VALUES[i]?.[1] === true).length}/${rows.length}`,
                `${rows.filter((_, i) => ROW_VALUES[i]?.[2] === true).length}/${rows.length}`,
              ].map((score, index) => (
                <div
                  key={score + index}
                  className="px-3 py-4 text-center"
                  style={{
                    background: index === 0
                      ? "linear-gradient(180deg, color-mix(in srgb, var(--color-primary-300) 16%, var(--color-ink-200)) 0%, var(--color-ink-200) 100%)"
                      : "var(--color-ink-200)",
                  }}
                >
                  <div className="font-display text-2xl font-bold text-txt-1">{score}</div>
                  <div className="mt-1 text-[10px] font-mono uppercase tracking-[.18em] text-txt-4">
                    {meta.matchScore}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        <div
          className="overflow-hidden border"
          style={{
            borderColor: "color-mix(in srgb, var(--color-primary-300) 18%, var(--color-border))",
            background: "var(--color-ink-200)",
            boxShadow: "0 24px 70px rgba(0, 0, 0, 0.24)",
          }}
        >
          <div
            className="hidden grid-cols-[minmax(0,1.15fr)_minmax(0,.85fr)_120px_120px_120px] border-b lg:grid"
            style={{ borderColor: "var(--color-border)" }}
          >
            <div className="px-6 py-4 text-[10px] font-mono font-bold uppercase tracking-[.24em] text-txt-4">
              {meta.capability}
            </div>
            <div className="px-5 py-4 text-[10px] font-mono font-bold uppercase tracking-[.24em] text-txt-4">
              {meta.edge}
            </div>
            {columns.map((label, index) => (
              <div
                key={label}
                className="px-3 py-4 text-center text-[10px] font-mono font-bold uppercase tracking-[.24em]"
                style={{
                  color: COLUMN_ACCENTS[index].text,
                  background: COLUMN_ACCENTS[index].surface,
                  borderLeft: "1px solid var(--color-border)",
                }}
              >
                {label}
              </div>
            ))}
          </div>

          <div className="hidden lg:block">
            {rows.map((row, rowIndex) => {
              const values = ROW_VALUES[rowIndex] ?? [true, false, false];
              return (
                <div
                  key={row.label}
                  className="grid grid-cols-[minmax(0,1.15fr)_minmax(0,.85fr)_120px_120px_120px]"
                  style={{
                    borderTop: rowIndex === 0 ? "none" : "1px solid var(--color-border)",
                    background: rowIndex % 2 === 0 ? "rgba(255,255,255,0.01)" : "transparent",
                  }}
                >
                  <div className="px-6 py-5">
                    <div className="text-[15px] font-semibold text-txt-1">{row.label}</div>
                  </div>
                  <div className="px-5 py-5 text-sm leading-6 text-txt-3">
                    {row.note}
                  </div>
                  {values.map((value, index) => (
                    <div
                      key={`${row.label}-${columns[index]}`}
                      className="flex items-center justify-center px-3 py-5"
                      style={{
                        borderLeft: "1px solid var(--color-border)",
                        background: index === 0
                          ? "linear-gradient(180deg, color-mix(in srgb, var(--color-primary-300) 10%, transparent) 0%, transparent 100%)"
                          : "transparent",
                      }}
                    >
                      <ValuePill value={value} labels={meta} />
                    </div>
                  ))}
                </div>
              );
            })}
          </div>

          <div className="space-y-3 p-3 lg:hidden">
            {rows.map((row, rowIndex) => {
              const values = ROW_VALUES[rowIndex] ?? [true, false, false];
              return (
                <div
                  key={row.label}
                  className="border p-4"
                  style={{
                    borderColor: "var(--color-border)",
                    background:
                      "linear-gradient(180deg, rgba(255,255,255,0.02) 0%, rgba(255,255,255,0) 100%), var(--color-ink-100)",
                  }}
                >
                  <div className="text-sm font-semibold text-txt-1">{row.label}</div>
                  <div className="mt-1 text-[12px] leading-5 text-txt-3">{row.note}</div>
                  <div className="mt-4 grid grid-cols-3 gap-2">
                    {columns.map((label, index) => (
                      <div
                        key={`${row.label}-${label}`}
                        className="border px-2 py-3 text-center"
                        style={{
                          borderColor: COLUMN_ACCENTS[index].border,
                          background: COLUMN_ACCENTS[index].surface,
                        }}
                      >
                        <div className="mb-2 text-[9px] font-mono font-bold uppercase tracking-[.18em] text-txt-4">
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

        <div className="mt-6 flex flex-wrap items-center gap-3 text-[11px] font-mono uppercase tracking-[.16em] text-txt-4">
          <span className="inline-flex items-center gap-2 border px-3 py-1.5" style={{ borderColor: "var(--color-border)" }}>
            <span className="h-2 w-2 rounded-full bg-[#1D9E75]" />
            {t("whyTapiz.legend.yes")}
          </span>
          <span className="inline-flex items-center gap-2 border px-3 py-1.5" style={{ borderColor: "var(--color-border)" }}>
            <span className="h-2 w-2 rounded-full bg-[#BA7517]" />
            {t("whyTapiz.legend.partial")}
          </span>
          <span className="inline-flex items-center gap-2 border px-3 py-1.5" style={{ borderColor: "var(--color-border)" }}>
            <span className="h-2 w-2 rounded-full bg-[var(--color-txt-4)]" />
            {t("whyTapiz.legend.no")}
          </span>
        </div>
      </div>
    </section>
  );
}
