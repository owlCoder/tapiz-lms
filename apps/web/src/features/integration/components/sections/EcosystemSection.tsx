import type { ReactNode } from "react";
import { FormIcon, Mail } from "@tapizlabs/ui";
import { useNamespace } from "../../../../i18n/useNamespace";
import { SectionHeader } from "../../../landing/components/primitives/SectionHeader";
import { LogoMarkTile } from "../../../landing/components/primitives/LogoMarkTile";
import type { LogoMarkVariant } from "../../../landing/models/ecosystemProducts";
import { IntegrationCta } from "../primitives/IntegrationCta";

type Tool = { name: string; body: string };
type ArchitecturePoint = { title: string; body: string };

// Order mirrors the "ecosystem.tools" locale array: LMS, Boards, Whiteboard, Mail, Forms&Docs, Cloud.
// Mail and Forms/Docs aren't standalone ecosystem products with their own LogoMark, so they get a plain icon instead.
const TOOL_ICONS: (LogoMarkVariant | ReactNode)[] = [
  "lms",
  "boards",
  "whiteboard",
  <Mail size={22} />,
  <FormIcon size={22} />,
  "cloud",
];

function isLogoMarkVariant(value: LogoMarkVariant | ReactNode): value is LogoMarkVariant {
  return typeof value === "string";
}

export function EcosystemSection() {
  const { t } = useNamespace("integration");
  const tools = t("ecosystem.tools", { returnObjects: true }) as Tool[];
  const architecturePoints = t("ecosystem.architecturePoints", { returnObjects: true }) as ArchitecturePoint[];

  return (
    <article className="lp-integration-panel">
      <SectionHeader eyebrow={t("ecosystem.pill")} title={t("ecosystem.title")} description={t("ecosystem.description")} align="center" />

      <h2>{t("ecosystem.toolsTitle")}</h2>
      <div className="lp-integration-grid-2">
        {tools.map((tool, index) => {
          const icon = TOOL_ICONS[index];
          return (
            <div key={tool.name} className={`lp-integration-card ${index === 0 ? "is-primary" : ""}`}>
              {isLogoMarkVariant(icon)
                ? <LogoMarkTile variant={icon} size={26} tone="mono" />
                : <span className="lp-integration-card-icon is-mono" aria-hidden="true">{icon}</span>}
              <h3>{tool.name}</h3>
              <p>{tool.body}</p>
            </div>
          );
        })}
      </div>

      <h2>{t("ecosystem.architectureTitle")}</h2>
      <div className="lp-integration-card is-muted">
        <p>{t("ecosystem.architectureBody")}</p>
        <ul>
          {architecturePoints.map((point) => (
            <li key={point.title}><strong>{point.title}:</strong> {point.body}</li>
          ))}
        </ul>
      </div>

      <h2>{t("ecosystem.adminTitle")}</h2>
      <p className="lp-integration-footnote">{t("ecosystem.adminBody")}</p>

      <IntegrationCta
        title={t("ecosystem.cta.title")}
        description={t("ecosystem.cta.description")}
        buttonLabel={t("ecosystem.cta.buttonLabel")}
        href={t("ecosystem.cta.href")}
      />
    </article>
  );
}
