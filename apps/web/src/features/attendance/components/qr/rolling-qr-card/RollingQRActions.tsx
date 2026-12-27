import { ArrowRight, Ban } from "@tapizlabs/ui";
import { FormError } from "@tapizlabs/ui";
import { Button } from "@tapizlabs/ui";

type RollingQRActionsProps = {
  error: string | null;
  invalidating: boolean;
  isExpired: boolean;
  rotating: boolean;
  revokeLabel: string;
  rotateLabel: string;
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
  rotateLabel,
  rotateTitle,
  onInvalidate,
  onRotate,
}: RollingQRActionsProps) {
  return (
    <>
      <div className="flex gap-2 max-sm:[&>button]:flex-1">
        <Button
          variant="secondary"
          size="sm"
          onClick={onRotate}
          disabled={rotating || isExpired}
          title={rotateTitle}
          loading={rotating}
          icon={<ArrowRight size={16} />}
        >
          {rotateLabel}
        </Button>
        <Button
          variant="outline-danger"
          size="sm"
          onClick={onInvalidate}
          disabled={invalidating || isExpired}
          loading={invalidating}
          icon={<Ban size={16} />}
        >
          {revokeLabel}
        </Button>
      </div>
      <FormError message={error ?? ""} />
    </>
  );
}
