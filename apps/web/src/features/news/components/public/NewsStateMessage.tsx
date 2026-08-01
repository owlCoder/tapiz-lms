import { Link } from "react-router-dom";
import { TableEmptyState } from "../../../../shared/components/shared/TableEmptyState";

interface NewsStateMessageProps {
  message: string;
  actionHref?: string;
  actionLabel?: string;
}

export function NewsStateMessage({ message, actionHref, actionLabel }: NewsStateMessageProps) {
  return (
    <TableEmptyState
      glyph="messages"
      message={message}
      action={actionHref && actionLabel ? (
        <Link className="text-primary-300 underline" to={actionHref}>
          {actionLabel}
        </Link>
      ) : undefined}
    />
  );
}
