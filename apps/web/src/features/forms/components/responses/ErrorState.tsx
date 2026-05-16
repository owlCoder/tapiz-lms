// Error placeholder shown when responses fail to load.
import * as Icon from "../../../../shared/components/icons";

export function ErrorState() {
  return (
    <div className="card text-center py-12 text-red-400">
      <Icon.Alert size={32} className="mx-auto mb-2 opacity-50" />
      <p className="text-sm">Greška pri ucitavanju odgovora.</p>
    </div>
  );
}
