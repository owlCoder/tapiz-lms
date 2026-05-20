import { useNamespace } from "../../../i18n/useNamespace";
import { SearchInput } from "../../../shared/components/shared/SearchInput";

interface SearchBarProps {
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
  width?: number;
}

export function SearchBar({ value, onChange, placeholder, width = 320 }: SearchBarProps) {
  const { t } = useNamespace("admin");

  return (
    <SearchInput
      value={value}
      onChange={onChange}
      placeholder={placeholder ?? t("shared.searchPlaceholder")}
      style={{ width }}
      inputClassName="w-full pr-3 py-2 text-sm bg-ink-300 border border-border text-txt-1 outline-none focus:border-primary-300"
      iconClassName="text-txt-4"
      clearable={false}
    />
  );
}
