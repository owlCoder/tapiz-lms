import { Search, X } from "@tapizlabs/ui";

interface ListSearchInputProps {
  value: string;
  onChange: (value: string) => void;
  placeholder: string;
  /** Accessible label; defaults to the placeholder. */
  label?: string;
  className?: string;
}

/**
 * Single-line filter box used above list/card collections (study programs,
 * departments, inventory). Kept here rather than per-feature so every list
 * search looks and behaves the same.
 */
export function ListSearchInput({
  value,
  onChange,
  placeholder,
  label,
  className = "",
}: ListSearchInputProps) {
  return (
    <div className={`relative ${className}`}>
      <Search
        size={15}
        aria-hidden="true"
        className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-txt-4"
      />
      <input
        type="search"
        value={value}
        aria-label={label ?? placeholder}
        placeholder={placeholder}
        onChange={(event) => onChange(event.target.value)}
        className="h-10 w-full rounded-xl border border-border/60 bg-ink-200 pl-9 pr-9 text-sm text-txt-1 outline-none transition-colors placeholder:text-txt-4 focus:border-txt-1 [&::-webkit-search-cancel-button]:appearance-none"
      />
      {value && (
        <button
          type="button"
          onClick={() => onChange("")}
          aria-label={label ? `${label}: clear` : "Clear"}
          className="absolute right-2.5 top-1/2 flex h-6 w-6 -translate-y-1/2 items-center justify-center rounded-lg text-txt-4 transition-colors hover:bg-ink-300/60 hover:text-txt-2"
        >
          <X size={13} />
        </button>
      )}
    </div>
  );
}
