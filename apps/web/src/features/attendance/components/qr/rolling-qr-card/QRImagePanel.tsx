import { Spinner } from "@tapizlabs/ui";
import { useTranslation } from "react-i18next";

type QRImagePanelProps = {
  qrDataUrl: string;
  rotating: boolean;
  wrapperRef: React.RefObject<HTMLDivElement | null>;
};

export function QRImagePanel({ qrDataUrl, rotating, wrapperRef }: QRImagePanelProps) {
  const { t } = useTranslation("attendance");

  return (
    <div ref={wrapperRef} className="relative flex min-h-96 items-center justify-center overflow-hidden bg-ink-100/42 p-6">
      {rotating && (
        <div className="absolute inset-0 z-10 flex items-center justify-center bg-ink-100/45 backdrop-blur-sm">
          <Spinner size="w-8 h-8" color="text-primary-500" />
        </div>
      )}
      <div className="relative overflow-hidden rounded-2xl border border-white/70 bg-white p-4 shadow-[0_18px_44px_rgba(0,0,0,0.16)]">
        <img
          src={qrDataUrl}
          alt={t("qrCard.qrAlt")}
          className={`mx-auto size-64 transition-opacity duration-300 lg:size-72 ${rotating ? "opacity-30" : "opacity-100"}`}
        />
      </div>
    </div>
  );
}
