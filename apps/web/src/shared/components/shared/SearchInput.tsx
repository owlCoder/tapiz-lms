// Controlled text input with a search icon and clear button.
import { Search, X } from "../icons";

interface Props {
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
  className?: string;
}

export function SearchInput({ value, onChange, placeholder = "Pretražite...", className = "" }: Props) {
  return (
    <div className={`relative ${className}`}>
      <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-600 pointer-events-none">
        <Search size={15} />
      </span>
      <input
        type="text"
        className={`input-field pl-9`}
        placeholder={placeholder}
        value={value}
        onChange={(e) => onChange(e.target.value)}
      />
      {value && <button
        onClick={() => onChange("")}
        className="absolute right-2 top-1/2 -translate-y-1/2 p-1 rounded-lg text-gray-400 hover:text-gray-600 hover:bg-gray-100 transition-colors"
        title="Brisanje pretrage"
      >
        <X size={14} />
      </button>
      }
    </div>
  );
}
