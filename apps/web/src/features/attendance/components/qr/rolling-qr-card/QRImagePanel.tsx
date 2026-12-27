import { Spinner } from "@tapizlabs/ui";
import { useTranslation } from "react-i18next";

type QRImagePanelProps = {
  qrDataUrl: string;
  rotating: boolean;
  wrapperRef: React.RefObject<HTMLDivElement | null>;
};

/** The code as large as its box allows, for the back row of the room. */
export function QRImagePanel({ qrDataUrl, rotating, wrapperRef }: QRImagePanelProps) {
  const { t } = useTranslation("attendance");

  return (
    <div ref={wrapperRef} className="relative flex min-h-72 flex-1 items-center justify-center overflow-hidden px-4 pb-4">
      {rotating && (
        <div className="absolute inset-0 z-10 flex items-center justify-center bg-ink-100/45 backdrop-blur-sm">
          <Spinner size="w-8 h-8" color="text-primary-500" />
        </div>
      )}
      {/* Black on white in every theme, so that any camera can read it. */}
      <div className="aspect-square h-full max-h-full max-w-full rounded-2xl border border-(--tapiz-card-border) bg-white p-3">
        <img
          src={qrDataUrl}
          alt={t("qrCard.qrAlt")}
          className={`size-full object-contain transition-opacity duration-300 ${rotating ? "opacity-30" : "opacity-100"}`}
        />
      </div>
    </div>
  );
}
