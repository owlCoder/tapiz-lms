import Layout from "../../../shared/components/layout/UILayout";
import { SectionHeader } from "../../../features/dashboard";
import { AssistantOfficeHoursPanel } from "../../../features/officeHours";

export default function OfficeHoursPage() {
  return (
    <Layout>
      <div className="flex flex-col gap-7 py-7">
        <section>
          <SectionHeader num="01" title="Konsultacije" />
          <AssistantOfficeHoursPanel />
        </section>
      </div>
    </Layout>
  );
}
