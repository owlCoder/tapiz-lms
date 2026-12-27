import { Suspense, useCallback, useMemo, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { useLocation } from "react-router-dom";
import { HelpCircle } from "@tapizlabs/ui";
import { pageHelp } from "../models/pageHelp";
import { PageGuide } from "./PageGuide";
import "./help.css";

/** The help button of the top bar. Open help follows the user from page to page. */
export function HelpButton({ role }: { role: string | undefined }) {
  const { pathname, search } = useLocation();
  const { t } = useTranslation("common");
  const [open, setOpen] = useState(false);
  const button = useRef<HTMLButtonElement>(null);
  const steps = useMemo(() => pageHelp(role, pathname, search), [role, pathname, search]);
  const close = useCallback(() => {
    setOpen(false);
    button.current?.focus();
  }, []);

  if (!steps.length) return null;

  return (
    <>
      <button ref={button} type="button" className="help-button" aria-label={t("sidebar.help")} title={t("sidebar.help")} aria-expanded={open} onClick={() => setOpen(!open)}>
        <HelpCircle size={18} aria-hidden="true" />
      </button>
      {open && (
        <Suspense fallback={null}>
          <PageGuide key={`${pathname}${search}`} steps={steps} onClose={close} />
        </Suspense>
      )}
    </>
  );
}
