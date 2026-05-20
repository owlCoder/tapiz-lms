import { useNamespace } from "../../../i18n/useNamespace";
import { Search } from "../../../shared/components/icons";

interface SearchBarProps {
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
  width?: number;
}

export function SearchBar({ value, onChange, placeholder, width = 320 }: SearchBarProps) {
  const { t } = useNamespace("admin");

  return (
    <div className="relative" style={{ width }}>
      <span className="absolute left-3 top-1/2 -translate-y-1/2 text-txt-4 pointer-events-none">
        <Search size={14} />
      </span>
      <input
        type="text"
        placeholder={placeholder ?? t("shared.searchPlaceholder")}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="w-full pl-9 pr-3 py-2 text-sm bg-ink-300 border border-border text-txt-1 outline-none focus:border-primary-300"
      />
    </div>
  );
}

