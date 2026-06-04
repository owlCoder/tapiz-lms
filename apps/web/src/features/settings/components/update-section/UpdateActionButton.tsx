import { useNamespace } from "../../../../i18n/useNamespace";
import { RefreshCw } from "@tapiz/ui";
import { Button } from "@tapiz/ui";
import type { UpdateActionButtonProps } from "./types";

export function UpdateActionButton({ status, onStartCheck }: UpdateActionButtonProps) {
  const { t } = useNamespace("settings");
  const checking = status === "checking";

  return (
    <Button
      variant="primary"
      fullWidth
      icon={<RefreshCw size={16} className={checking ? "animate-spin" : ""} />}
      disabled={checking}
      onClick={onStartCheck}
    >
      {checking ? t("updates.checking") : t("updates.checkUpdates")}
    </Button>
  );
}

