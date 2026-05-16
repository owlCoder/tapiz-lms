// Empty-state illustration shown when a form has no responses yet.
import { Button } from "../../../../shared/components/ui/forms/Button";
import * as Icon from "../../../../shared/components/icons";

interface EmptyResponsesProps {
  onCopyLink: () => void;
}

export function EmptyResponses({ onCopyLink }: EmptyResponsesProps) {
  return (
    <div className="card text-center py-16 text-gray-400">
      <div className="mb-3 opacity-30 flex justify-center">
        <Icon.FormIcon size={44} />
      </div>
      <p className="text-sm font-medium">Nema odgovora</p>
      <p className="text-xs mt-1 mb-4">Podelite javni link da biste prikupili odgovore.</p>
      <Button variant="secondary" icon={<Icon.Copy size={14} />} onClick={onCopyLink}>
        Kopiranje javnog linka
      </Button>
    </div>
  );
}
