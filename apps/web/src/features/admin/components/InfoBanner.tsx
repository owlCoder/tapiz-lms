import { Info } from "../../../shared/components/icons";

interface InfoBannerProps {
  text: string;
}

export function InfoBanner({ text }: InfoBannerProps) {
  return (
    <div className="flex items-start gap-2 px-3 py-2.5 rounded-xl bg-primary-50 border border-primary-100 text-xs text-primary-700">
      <Info size={14} className="shrink-0 mt-0.5" />
      <p>{text}</p>
    </div>
  );
}

