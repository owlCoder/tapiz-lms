import { useNamespace } from "../../../../../i18n/useNamespace";
import { FooterIcon } from "./FooterIcon";
import type { FooterNavColumn } from "./types";

export function useFooterNav(): FooterNavColumn[] {
  const { t } = useNamespace("landing");

  return [
    {
      heading: t("footer.columns.product"),
      links: [
        { label: t("footer.links.features"), href: "#features", icon: <FooterIcon d={<><rect x="3" y="3" width="7" height="7" rx="1" stroke="currentColor" strokeWidth="1.8" /><rect x="14" y="3" width="7" height="7" rx="1" stroke="currentColor" strokeWidth="1.8" /><rect x="3" y="14" width="7" height="7" rx="1" stroke="currentColor" strokeWidth="1.8" /><polyline points="14,16 16,18 20,13" stroke="currentColor" strokeWidth="1.8" /></>} /> },
        { label: t("footer.links.pricing"), href: "#pricing", icon: <FooterIcon d={<><rect x="2" y="5" width="20" height="14" rx="2" stroke="currentColor" strokeWidth="1.8" /><path d="M2 10h20" stroke="currentColor" strokeWidth="1.8" /></>} /> },
        { label: t("footer.links.faq"), href: "#faq", icon: <FooterIcon d={<><circle cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="1.8" /><path d="M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3" stroke="currentColor" strokeWidth="1.8" /><circle cx="12" cy="17" r=".5" fill="currentColor" stroke="none" /></>} /> },
      ],
    },
    {
      heading: t("footer.columns.access"),
      links: [
        { label: t("footer.links.login"), to: "/login", icon: <FooterIcon d="M15 3h4a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-4M10 17l5-5-5-5M15 12H3" /> },
        { label: t("footer.links.register"), to: "/register", icon: <FooterIcon d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2M12 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM19 8v6M22 11h-6" /> },
        { label: t("footer.links.forgotPassword"), to: "/forgot-password", icon: <FooterIcon d="M15 7h3a2 2 0 0 1 2 2v6a2 2 0 0 1-2 2h-3M7 7H4a2 2 0 0 0-2 2v6a2 2 0 0 0 2 2h3M10 10h4M10 14h4" /> },
      ],
    },
    {
      heading: t("footer.columns.system"),
      links: [
        { label: t("footer.links.statusPage"), href: "https://status.tapiz.site", icon: <FooterIcon d={<><circle cx="12" cy="12" r="3" fill="currentColor" stroke="none" /><circle cx="12" cy="12" r="9" stroke="currentColor" strokeWidth="1.8" /><path d="M12 3v2M12 19v2M3 12h2M19 12h2" stroke="currentColor" strokeWidth="1.8" /></>} /> },
        { label: t("footer.links.changelog"), to: "/changelog", icon: <FooterIcon d="M12 20h9M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z" /> },
      ],
    },
  ];
}
