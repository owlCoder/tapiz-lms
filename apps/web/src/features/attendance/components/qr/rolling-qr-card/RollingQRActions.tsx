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
      <div className="flex flex-col gap-2.5">
        <Button
          variant="primary"
          size="sm"
          fullWidth
          onClick={onRotate}
          disabled={rotating || isExpired}
          title={rotateTitle}
          loading={rotating}
          icon={<ArrowRight size={16} />}
        >
          <span className="hidden md:block">{rotateLabel}</span>
          <span className="md:hidden">{rotateLabelShort}</span>
        </Button>
        <Button
          variant="outline-danger"
          size="sm"
          fullWidth
          onClick={onInvalidate}
          disabled={invalidating || isExpired}
          loading={invalidating}
          icon={<Ban size={16} />}
        >
          <span className="hidden md:block">{revokeLabel}</span>
          <span className="md:hidden">{revokeLabelShort}</span>
        </Button>
      </div>
      <FormError message={error ?? ""} />
    </>
  );
}
