export type CompareValue = boolean | "partial";

export type ValuePillLabels = {
  yesShort: string;
  partialShort: string;
  noShort: string;
};

export function ValuePill({ value, labels }: { value: CompareValue; labels: ValuePillLabels }) {
  if (value === true) {
    return (
      <span
        className="inline-flex min-w-11 items-center justify-center border px-2.5 py-1 text-[10px] font-mono font-bold uppercase tracking-[.18em]"
        style={{ color: "#7FF2C5", borderColor: "rgba(127, 242, 197, 0.35)", background: "rgba(29, 158, 117, 0.14)" }}
      >
        {labels.yesShort}
      </span>
    );
  }

  if (value === "partial") {
    return (
      <span
        className="inline-flex min-w-11 items-center justify-center border px-2.5 py-1 text-[10px] font-mono font-bold uppercase tracking-[.18em]"
        style={{ color: "#FFD27B", borderColor: "rgba(255, 210, 123, 0.28)", background: "rgba(186, 117, 23, 0.14)" }}
      >
        {labels.partialShort}
      </span>
    );
  }

  return (
    <span
      className="inline-flex min-w-11 items-center justify-center border px-2.5 py-1 text-[10px] font-mono font-bold uppercase tracking-[.18em]"
      style={{ color: "var(--color-txt-4)", borderColor: "var(--color-border)", background: "rgba(255,255,255,0.02)" }}
    >
      {labels.noShort}
    </span>
  );
}
