import { CreditCard } from "@tapizlabs/ui";

type Props = {
  size?: number;
  className?: string;
};

export function LicenseIcon({ size = 18, className }: Props) {
  return <CreditCard size={size} className={className} />;
}
