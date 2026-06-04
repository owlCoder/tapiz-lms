import { useTranslation } from "react-i18next";
import { Check, Trash } from "@tapizlabs/ui";
import { Button } from "@tapizlabs/ui";
import type { IncidentActionsProps } from "./types";

export function IncidentActions({ status, resolving, onResolve, onDelete }: IncidentActionsProps) {
  const { t } = useTranslation("admin");

  return (
    <div className="flex gap-2 flex-wrap">
      {status !== "resolved" && (
        <Button variant="primary" size="xs" icon={<Check size={12} />} onClick={onResolve} loading={resolving}>
          {t("status.markResolved")}
        </Button>
      )}
      <Button variant="danger" size="xs" icon={<Trash size={12} />} onClick={onDelete}>
        {t("status.deleteIncident")}
      </Button>
    </div>
  );
}

