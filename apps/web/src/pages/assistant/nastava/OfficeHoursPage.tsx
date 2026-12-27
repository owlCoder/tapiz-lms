import { AssistantOfficeHoursPanel } from "../../../features/officeHours";
import { useNamespace } from "../../../i18n/useNamespace";

export default function OfficeHoursPage() {
  useNamespace("subjects");
  return <AssistantOfficeHoursPanel />;
}
