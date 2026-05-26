import { useState } from "react";
import {
  FooterBottomBar,
  FooterBrand,
  FooterNavColumns,
  PrivacyPolicy,
  TermsOfService,
  useFooterNav,
} from "./footer-section";

export function Footer() {
  const [showPrivacy, setShowPrivacy] = useState(false);
  const [showTerms, setShowTerms] = useState(false);
  const navColumns = useFooterNav();

  return (
    <>
      {showPrivacy && <PrivacyPolicy onClose={() => setShowPrivacy(false)} />}
      {showTerms && <TermsOfService onClose={() => setShowTerms(false)} />}

      <footer className="border-t border-border bg-ink-200">
        <div className="max-w-6xl mx-auto px-6 py-12 grid grid-cols-1 md:grid-cols-[1fr_auto] gap-10">
          <FooterBrand />
          <FooterNavColumns columns={navColumns} />
        </div>
        <FooterBottomBar onPrivacyClick={() => setShowPrivacy(true)} onTermsClick={() => setShowTerms(true)} />
      </footer>
    </>
  );
}
