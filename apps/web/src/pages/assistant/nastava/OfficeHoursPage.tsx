import { useState } from "react";
import { useTranslation } from "react-i18next";
import { ThemedPageHeader as PageHeader } from "@/shared/components/ui/ThemedPageHeader";
import { Button, InfoBanner, Plus } from "@tapizlabs/ui";
import { AssistantOfficeHoursPanel } from "../../../features/officeHours";
import * as Icon from "@tapizlabs/ui";

export default function OfficeHoursPage() {
  const { t } = useTranslation("subjects");
  const [createOpen, setCreateOpen] = useState(false);

  return (
      <div className="flex w-full flex-col gap-6 px-2 py-6">
        <PageHeader
          title={t("officeHoursPage.title")}
          subtitle={t("officeHoursPage.subtitle")}
          icon={<Icon.OfficeHours size={20} />}
          action={(
            <Button variant="primary" icon={<Plus size={14} />} onClick={() => setCreateOpen(true)}>
              {t("officeHours.newSlot")}
            </Button>
          )}
          aside={<InfoBanner text={t("officeHoursPage.info")} />}
        />
        <AssistantOfficeHoursPanel createOpen={createOpen} onCreateOpenChange={setCreateOpen} />
      </div>
  );
}
