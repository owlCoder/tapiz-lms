import { StudentActivityView } from "../../../features/analytics";
import { useNamespace } from "../../../i18n/useNamespace";

export default function StudentTrendPage() {
  useNamespace(["subjects", "analytics", "attendance"]);
  return (
    <div className="w-full space-y-4">
      <StudentActivityView />
    </div>
  );
}
