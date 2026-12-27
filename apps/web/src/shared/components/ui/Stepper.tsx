import { Minus, Plus } from "@tapizlabs/ui";

interface StepperProps {
  /** Names the field for screen readers. */
  label: string;
  value: number;
  min?: number;
  max: number;
  decreaseLabel: string;
  increaseLabel: string;
  onChange: (value: number) => void;
}

const BUTTON = "grid h-full w-9 shrink-0 cursor-pointer place-items-center text-txt-2 hover:bg-ink-300 hover:text-txt-1 disabled:cursor-default disabled:opacity-35 disabled:hover:bg-transparent";

/** A small whole number, typed or stepped. */
export function Stepper({ label, value, min = 0, max, decreaseLabel, increaseLabel, onChange }: StepperProps) {
  const within = (next: number) => Math.min(max, Math.max(min, Math.trunc(next) || 0));
  return (
    <span className="inline-flex h-9 shrink-0 items-stretch overflow-hidden rounded-[10px] border border-border bg-ink-200">
      <button type="button" className={BUTTON} aria-label={`${decreaseLabel}: ${label}`} disabled={value <= min} onClick={() => onChange(within(value - 1))}>
        <Minus size={14} />
      </button>
      <input
        type="number"
        inputMode="numeric"
        aria-label={label}
        min={min}
        max={max}
        value={value}
        onChange={(e) => onChange(within(Number(e.target.value)))}
        onFocus={(e) => e.target.select()}
        className="w-11 [appearance:textfield] border-x border-border bg-transparent text-center font-mono text-sm font-semibold text-txt-1 outline-none focus:bg-ink-300 [&::-webkit-inner-spin-button]:appearance-none"
      />
      <button type="button" className={BUTTON} aria-label={`${increaseLabel}: ${label}`} disabled={value >= max} onClick={() => onChange(within(value + 1))}>
        <Plus size={14} />
      </button>
    </span>
  );
}
