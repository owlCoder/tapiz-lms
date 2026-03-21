type Variant = "active" | "inactive" | "warning" | "success" | "danger";

interface Props {
  variant: Variant;
  label: string;
}

const styles: Record<Variant, string> = {
  active:   "bg-emerald-50 text-emerald-700",
  success:  "bg-emerald-50 text-emerald-700",
  inactive: "bg-gray-100 text-gray-500",
  warning:  "bg-amber-50 text-amber-700",
  danger:   "bg-red-50 text-red-600",
};
const dotStyles: Record<Variant, string> = {
  active:   "bg-emerald-500",
  success:  "bg-emerald-500",
  inactive: "bg-gray-400",
  warning:  "bg-amber-500",
  danger:   "bg-red-400",
};

export function StatusBadge({ variant, label }: Props) {
  return (
    <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium ${styles[variant]}`}>
      <span className={`w-1.5 h-1.5 rounded-full ${dotStyles[variant]}`} />
      {label}
    </span>
  );
}
