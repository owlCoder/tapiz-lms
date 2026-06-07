import { SearchInput } from "../../../shared/components/shared/SearchInput";

interface AdminSearchInputProps {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  width?: number;
}

export function AdminSearchInput({ value, onChange, placeholder, width = 340 }: AdminSearchInputProps) {
  return (
    <SearchInput
      value={value}
      onChange={onChange}
      placeholder={placeholder}
      style={{ width: "100%", maxWidth: width }}
      inputClassName="w-full pr-3 py-2 text-sm bg-ink-300 border border-border text-txt-1 outline-none focus:border-primary-300"
      iconClassName="text-txt-4"
      clearable={false}
    />
  );
}

