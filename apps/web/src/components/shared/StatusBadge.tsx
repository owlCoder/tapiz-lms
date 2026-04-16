type Variant = "active" | "inactive" | "warning" | "success" | "danger";

interface Props {
  variant: Variant;
  label: string;
}

const styles: Record<Variant, string> = {
  active:   "bg-primary-50 text-primary-700",
  success:  "bg-primary-50 text-primary-700",
  inactive: "bg-gray-100 text-gray-500",
  warning:  "bg-amber-50 text-amber-700",
  danger:   "bg-red-50 text-red-600",
};

export function StatusBadge({ variant, label }: Props) {
  return (
    <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium ${styles[variant]}`}>
      {label}
    </span>
  );
}
