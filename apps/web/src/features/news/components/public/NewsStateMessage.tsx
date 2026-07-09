import { Link } from "react-router-dom";

interface NewsStateMessageProps {
  message: string;
  actionHref?: string;
  actionLabel?: string;
}

export function NewsStateMessage({ message, actionHref, actionLabel }: NewsStateMessageProps) {
  return (
    <div className="rounded-lg border border-dashed border-border-hi p-8 text-center text-sm text-txt-3">
      {message}
      {actionHref && actionLabel && (
        <>
          {" "}
          <Link className="text-primary-300 underline" to={actionHref}>
            {actionLabel}
          </Link>
        </>
      )}
    </div>
  );
}
