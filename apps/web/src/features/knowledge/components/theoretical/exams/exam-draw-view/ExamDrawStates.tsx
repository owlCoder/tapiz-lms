import { PageLoadingState } from "../../../../../../shared/components/ui/skeleton/PageLoadingState";
import { TableEmptyState } from "../../../../../../shared/components/shared/TableEmptyState";

interface EmptyStateProps {
  message: string;
}

export function ExamDrawLoadingState() {
  return (
    <PageLoadingState />
  );
}

export function ExamDrawEmptyState({ message }: EmptyStateProps) {
  return <TableEmptyState glyph="knowledge" message={message} />;
}
