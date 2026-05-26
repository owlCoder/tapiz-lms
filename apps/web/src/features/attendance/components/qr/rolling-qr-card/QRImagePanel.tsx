import { Spinner } from "../../../../../shared/components/ui/feedback/Spinner";

type QRImagePanelProps = {
  qrDataUrl: string;
  rotating: boolean;
  wrapperRef: React.RefObject<HTMLDivElement | null>;
};

export function QRImagePanel({ qrDataUrl, rotating, wrapperRef }: QRImagePanelProps) {
  return (
    <div ref={wrapperRef} className="relative flex justify-center">
      {rotating && (
        <div className="absolute inset-0 z-10 flex items-center justify-center backdrop-blur-sm">
          <Spinner size="w-8 h-8" color="text-primary-500" />
        </div>
      )}
      <div className="relative bg-white p-2 shadow-md">
        <img
          src={qrDataUrl}
          alt="QR kod"
          className={`mx-auto h-56 w-56 transition-opacity duration-300 sm:h-64 sm:w-64 ${rotating ? "opacity-30" : "opacity-100"}`}
        />
      </div>
    </div>
  );
}
