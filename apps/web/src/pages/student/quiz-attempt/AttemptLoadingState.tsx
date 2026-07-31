import { PageLoadingState } from "../../../shared/components/ui/skeleton/PageLoadingState";

export function AttemptLoadingState() {
  return (
    <div className="fixed inset-0 flex items-center justify-center bg-ink-100">
      <PageLoadingState />
    </div>
  );
}
