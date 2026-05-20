import { useNamespace } from '../../../i18n/useNamespace';
import type { CSSProperties } from "react";
import { Search, X } from "../icons";

interface Props {
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
  className?: string;
  style?: CSSProperties;
  inputClassName?: string;
  iconClassName?: string;
  clearable?: boolean;
}

export function SearchInput({
  value,
  onChange,
  placeholder,
  className = "",
  style,
  inputClassName = "input-field",
  iconClassName = "text-gray-600",
  clearable = true,
}: Props) {
  const { t } = useNamespace('common');
  return (
    <div className={`relative ${className}`} style={style}>
      <span className={`absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none ${iconClassName}`}>
        <Search size={15} />
      </span>
      <input
        type="text"
        className={`${inputClassName} pl-9`}
        placeholder={placeholder ?? t("common.search")}
        value={value}
        onChange={(e) => onChange(e.target.value)}
      />
      {clearable && value && <button
        onClick={() => onChange("")}
        className="absolute right-2 top-1/2 -translate-y-1/2 p-1 rounded-lg text-gray-400 hover:text-gray-600 hover:bg-gray-100 transition-colors"
        title={t("common.clearSearch")}
      >
        <X size={14} />
      </button>
      }
    </div>
  );
}
