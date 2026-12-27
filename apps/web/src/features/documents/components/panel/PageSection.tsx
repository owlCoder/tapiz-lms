import { Select } from "@tapizlabs/ui";
import { useTranslation } from "react-i18next";
import { InspectorSection } from "../../../../shared/components/ui/InspectorSection";
import type { PageConfig, PageMargin, PageOrientation, PageSize } from "../../models/DocumentConfig";

interface PageSectionProps {
  pageConfig: PageConfig;
  editable: boolean;
  onChange: (next: PageConfig) => void;
}

export function PageSection({ pageConfig, editable, onChange }: PageSectionProps) {
  const { t } = useTranslation("documents");

  return (
    <InspectorSection title={t("layout.groupPage")} collapsible>
      <label className="block">
        <span className="label">{t("layout.size")}</span>
        <Select disabled={!editable} value={pageConfig.size ?? "A4"} onChange={(event) => onChange({ ...pageConfig, size: event.target.value as PageSize })}>
          <option value="A4">{t("layout.sizeA4")}</option>
          <option value="Letter">{t("layout.sizeLetter")}</option>
        </Select>
      </label>
      <label className="block">
        <span className="label">{t("layout.orientation")}</span>
        <Select disabled={!editable} value={pageConfig.orientation ?? "portrait"} onChange={(event) => onChange({ ...pageConfig, orientation: event.target.value as PageOrientation })}>
          <option value="portrait">{t("layout.portrait")}</option>
          <option value="landscape">{t("layout.landscape")}</option>
        </Select>
      </label>
      <label className="block">
        <span className="label">{t("layout.margin")}</span>
        <Select disabled={!editable} value={pageConfig.margin ?? "normal"} onChange={(event) => onChange({ ...pageConfig, margin: event.target.value as PageMargin })}>
          <option value="normal">{t("layout.marginNormal")}</option>
          <option value="narrow">{t("layout.marginNarrow")}</option>
          <option value="wide">{t("layout.marginWide")}</option>
        </Select>
      </label>
    </InspectorSection>
  );
}
