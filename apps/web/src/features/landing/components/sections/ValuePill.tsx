import { Check, X } from "@tapizlabs/ui";

export type CompareValue = boolean | "partial";

export type ValuePillLabels = {
  yesShort: string;
  partialShort: string;
  noShort: string;
};

export function ValuePill({ value, labels }: { value: CompareValue; labels: ValuePillLabels }) {
  if (value === true) {
    return (
      <span className="landing-value-yes inline-flex min-w-20 items-center justify-center gap-1 border px-2.5 py-1 text-[10px] font-black uppercase tracking-[.14em]">
        <Check size={12} />
        {labels.yesShort}
      </span>
    );
  }

  if (value === "partial") {
    return (
      <span className="landing-value-partial inline-flex min-w-20 items-center justify-center gap-1 border px-2.5 py-1 text-[10px] font-black uppercase tracking-[.14em]">
        <span className="h-1.5 w-1.5 bg-current" />
        {labels.partialShort}
      </span>
    );
  }

  return (
    <span className="landing-value-no inline-flex min-w-20 items-center justify-center gap-1 border px-2.5 py-1 text-[10px] font-black uppercase tracking-[.14em]">
      <X size={12} />
      {labels.noShort}
    </span>
  );
}
