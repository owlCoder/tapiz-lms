# Landing and UI polish pass

Changes included in this build:

- Reworked `src/pages/public/LandingPage.tsx` to use localized copy from the existing `landing` namespace instead of hardcoded technical/internal design-system copy.
- Restored end-user branding in the landing navbar: Tapiz LMS, Learning Management System, and `/public/icon.svg` logo.
- Restored language switcher and theme toggle in the landing navbar.
- Removed public-facing technical copy such as `@tapizlabs/ui`, design-token implementation details and AI/framework wording.
- Kept the landing built on shared `@tapizlabs/ui` components: `MarketingShell`, `HeroFrame`, `MockupFrame`, `MetricCard`, `DataTable`, `FeatureCard`, `StatsBand`, `PricingCard`, `FAQSection`, `CTASection`.
- Added app-level design-system polish overrides in `src/index.css`:
  - softer `InfoBanner` borders for dark and light themes;
  - restored Tapiz signal shadow on primary buttons;
  - custom scrollbar styling;
  - stronger landing readability in both themes;
  - Tapiz token bridge from `--tapiz-*` variables to existing app theme variables;
  - lighter chart grid colors through `--chart-grid-color` and `--chart-axis-color`.
- Updated `src/utils/theme.ts` so Chart.js components that ask for `--color-border` receive chart-specific grid colors instead of heavy UI borders.
- Fixed sidebar brand readability on light theme by adding explicit `text-txt-1` on `Tapiz LMS`.

Note: local Vite font allow-list warnings caused by `npm link` are intentionally not addressed here, because they do not affect production when the package is consumed normally.
