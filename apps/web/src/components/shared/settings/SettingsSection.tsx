import { ChevronRight, Info } from "../../icons";

// ─── Section Components ───────────────────────────────────────────────────────

export function SLabel({ children }: { children: React.ReactNode }) {
  return (
    <p className="text-[10.5px] font-semibold uppercase tracking-widest px-1 mb-1.5 mt-5 first:mt-0 text-gray-500">
      {children}
    </p>
  );
}

export function SDivider() {
  return <div className="my-2 h-px bg-gray-200" />;
}

export function SRow({
  icon,
  label,
  desc,
  onClick,
  danger = false,
  right,
  disabled = false,
}: {
  icon: React.ReactNode;
  label: string;
  desc: string;
  onClick?: () => void;
  danger?: boolean;
  right?: React.ReactNode;
  disabled?: boolean;
}) {
  const baseClasses = `
    w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-left
    transition-all duration-150
    ${disabled ? "opacity-40 cursor-not-allowed" : "cursor-pointer hover:bg-gray-50"}
  `;

  const textColor = danger ? "text-red-600" : "text-gray-800";
  const iconBg = danger ? "bg-red-50" : "bg-primary-50";
  const iconColor = danger ? "text-red-600" : "text-primary-600";

  return (
    <button
      onClick={disabled ? undefined : onClick}
      disabled={disabled}
      className={`${baseClasses} ${textColor}`}
    >
      <div className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${iconBg} ${iconColor}`}>
        {icon}
      </div>
      <div className="flex-1 min-w-0">
        <div className={`text-sm font-medium ${danger ? "text-red-600" : "text-gray-800"}`}>
          {label}
        </div>
        <div className="text-xs mt-0.5 leading-snug text-gray-500">{desc}</div>
      </div>
      {right ?? <ChevronRight size={13} className="text-gray-400 opacity-50" />}
    </button>
  );
}

export function SInput({
  label,
  type = "text",
  value,
  onChange,
  placeholder,
  disabled,
}: {
  label: string;
  type?: string;
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
  disabled?: boolean;
}) {
  return (
    <div>
      <label className="block text-xs font-medium mb-1 text-gray-600">{label}</label>
      <input
        type={type}
        value={value}
        disabled={disabled}
        placeholder={placeholder}
        onChange={(e) => onChange(e.target.value)}
        className="block w-full px-3 py-2 rounded-lg text-sm bg-white border border-gray-200 text-gray-900 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed"
      />
    </div>
  );
}

export function ErrBanner({ msg }: { msg: string }) {
  return (
    <div className="flex items-center gap-2 px-3 py-2 rounded-lg text-xs bg-red-50 text-red-600 border border-red-200">
      <Info size={12} /> {msg}
    </div>
  );
}