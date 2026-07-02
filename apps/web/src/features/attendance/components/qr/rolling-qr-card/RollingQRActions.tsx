import { ArrowRight, Ban } from "@tapizlabs/ui";
import { FormError } from "@tapizlabs/ui";
import { Button } from "@tapizlabs/ui";

type RollingQRActionsProps = {
  error: string | null;
  invalidating: boolean;
  isExpired: boolean;
  rotating: boolean;
  revokeLabel: string;
  revokeLabelShort: string;
  rotateLabel: string;
  rotateLabelShort: string;
  rotateTitle: string;
  onInvalidate: () => void;
  onRotate: () => void;
};

export function RollingQRActions({
  error,
  invalidating,
  isExpired,
  rotating,
  revokeLabel,
  revokeLabelShort,
  rotateLabel,
  rotateLabelShort,
  rotateTitle,
  onInvalidate,
  onRotate,
}: RollingQRActionsProps) {
  return (
    <>
      <div className="flex flex-row gap-3 pt-2">
        <Button
          onClick={onInvalidate}
          disabled={invalidating || isExpired}
          className="flex flex-1 items-center justify-center gap-2 rounded-xl border border-red-300 bg-ink-100 px-4 py-2.5 text-sm font-medium text-red-600 transition-all hover:border-red-400 hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-40"
          loading={invalidating}
          icon={<Ban size={16} />}
        >
          <span className="hidden md:block">{revokeLabel}</span>
          <span className="md:hidden">{revokeLabelShort}</span>
        </Button>
        <Button
          onClick={onRotate}
          disabled={rotating || isExpired}
          className="flex flex-1 items-center justify-center gap-2 rounded-xl border border-border bg-ink-100 px-4 py-2.5 text-sm font-medium text-txt-1 transition-all hover:border-border-hi hover:bg-ink-200 disabled:cursor-not-allowed disabled:opacity-40"
          title={rotateTitle}
          loading={rotating}
          icon={<ArrowRight size={16} />}
        >
          <span className="hidden md:block">{rotateLabel}</span>
          <span className="md:hidden">{rotateLabelShort}</span>
        </Button>
      </div>
      <FormError message={error ?? ""} />
    </>
  );
}

