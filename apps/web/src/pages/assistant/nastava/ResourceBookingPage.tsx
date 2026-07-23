import { useState } from "react";
import { useTranslation } from "react-i18next";
import { ThemedPageHeader as PageHeader } from "@/shared/components/ui/ThemedPageHeader";
import { Button, InfoBanner, Plus } from "@tapizlabs/ui";
import { MyBookingsPanel } from "../../../features/resourceBooking";
import * as Icon from "@tapizlabs/ui";

export default function ResourceBookingPage() {
  const { t } = useTranslation("resourceBooking");
  const [createOpen, setCreateOpen] = useState(false);

  return (
    <div className="flex w-full flex-col gap-6 px-2 py-6">
      <PageHeader
        title={t("page.title")}
        subtitle={t("page.subtitle")}
        icon={<Icon.Monitor size={20} />}
        action={(
          <Button variant="primary" icon={<Plus size={14} />} onClick={() => setCreateOpen(true)}>
            {t("page.newBooking")}
          </Button>
        )}
        aside={<InfoBanner text={t("page.info")} />}
      />
      <MyBookingsPanel createOpen={createOpen} onCreateOpenChange={setCreateOpen} />
    </div>
  );
}
