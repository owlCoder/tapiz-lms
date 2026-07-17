import { useCallback } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { INTEGRATION_SECTION_IDS, isIntegrationSectionId, type IntegrationSectionId } from "../models/integrationSections";

function sectionFromHash(hash: string): IntegrationSectionId {
  const id = hash.replace(/^#/, "");
  return isIntegrationSectionId(id) ? id : INTEGRATION_SECTION_IDS[0];
}

export function useIntegrationTabs() {
  const location = useLocation();
  const navigate = useNavigate();
  const activeId = sectionFromHash(location.hash);

  const setActiveSection = useCallback((id: IntegrationSectionId) => {
    navigate({ hash: `#${id}` }, { replace: true });
    window.scrollTo({ top: 0, behavior: "smooth" });
  }, [navigate]);

  return { activeId, setActiveSection };
}
