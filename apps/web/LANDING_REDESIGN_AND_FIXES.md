# Tapiz React UI landing redesign + build fixes

## Landing redesign

`src/pages/public/LandingPage.tsx` is redesigned to use the new `@tapizlabs/ui` framework components instead of the old custom landing composition.

Main DS components now used:

- `MarketingShell`
- `AnnouncementBar`
- `HeroFrame`
- `MockupFrame`
- `MetricCard`
- `DataTable`
- `Surface`
- `FeatureCard`
- `FeatureGrid`
- `StatsBand`
- `SectionCard`
- `PricingCard`
- `TestimonialCard`
- `FAQSection`
- `CTASection`
- `LogoCloud`

The page is token-driven and light/dark compatible through `@tapizlabs/ui/theme.css`.

## Fixed build issues

### Tiptap

Added missing dependency:

```json
"@tiptap/extension-underline": "3.25.0"
```

Added `overrides` to keep all Tiptap packages pinned to `3.25.0`, avoiding duplicate `@tiptap/core` trees and broken command typings such as `toggleBold`, `toggleHeading`, `toggleBulletList`, etc.

After applying this version, run a clean install if Tiptap errors remain:

```powershell
Remove-Item -Recurse -Force node_modules
Remove-Item -Force package-lock.json
npm install
npm link @tapizlabs/ui
```

### Alert icon conflict

The new design system exports an `Alert` feedback component, while the app previously used `Alert` as an icon. All old icon usages were changed to `Info` to avoid `AlertProps` TypeScript errors.

### Faculty manager dashboard

Added missing import for `ActivityTimelinePanel` in:

```txt
src/pages/faculty-manager/FMDashboardPage.tsx
```

### Landing feature type

Fixed `LandingFeatureItem` type export compatibility in:

```txt
src/features/landing/components/sections/features-panel/types.ts
```

### Vite local link support

Added `resolve.dedupe` for React/Tiptap and `server.fs.allow` for local package development.
