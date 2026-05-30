import { ArrowRight, Ban } from "../../../../../shared/components/icons";
import { FormError } from "../../../../../shared/components/ui/feedback/FormError";
import { Button } from "../../../../../shared/components/ui/forms/Button";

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
      <div className="flex flex-row gap-3 pt-2">
        <Button
          onClick={onInvalidate}
          disabled={invalidating || isExpired}
          className="flex flex-1 items-center justify-center gap-2 rounded-xl border border-red-300 bg-white px-4 py-2.5 text-sm font-medium text-red-600 transition-all hover:border-red-400 hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-40"
          loading={invalidating}
          icon={<Ban size={16} />}
        >
          <span className="hidden md:block">{revokeLabel}</span>
          <span className="md:hidden">Invalidacija&nbsp;koda</span>
        </Button>
        <Button
          onClick={onRotate}
          disabled={rotating || isExpired}
          className="flex flex-1 items-center justify-center gap-2 rounded-xl border border-gray-300 bg-gray-50 px-4 py-2.5 text-sm font-medium text-gray-700 transition-all hover:border-gray-400 hover:bg-gray-100 disabled:cursor-not-allowed disabled:opacity-40"
          title={rotateTitle}
          loading={rotating}
          icon={<ArrowRight size={16} />}
        >
          <span className="hidden md:block">{rotateLabel}</span>
          <span className="md:hidden">Rotacija&nbsp;koda</span>
        </Button>
      </div>
      <FormError message={error ?? ""} />
    </>
  );
}
