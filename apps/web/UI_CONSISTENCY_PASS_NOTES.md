# UI consistency pass

This pass focuses on the screens outside the landing page that still had older custom Tailwind styling.

## Updated areas

- Added a legacy utility compatibility layer in `src/index.css`.
- Mapped old `bg-white`, `bg-gray-*`, `text-gray-*`, `border-gray-*`, `bg-primary-*`, `border-primary-*` classes to Tapiz semantic tokens, especially in dark mode.
- Softened app-wide skeleton backgrounds and removed accidental bright/white borders.
- Normalized old custom tabs so active/inactive states fit the Tapiz brutal/enterprise style.
- Polished subject tabs and assistant management panel colors.
- Softened assistant/user initials backgrounds so they no longer appear too bright on dark theme.
- Updated sidebar brand component to use token colors and keep `Tapiz LMS` readable in light and dark mode.
- Further softened chart grid/axis CSS variables.

## Why this approach

The app still has many older pages with custom Tailwind classes. Instead of rewriting every component at once, the compatibility layer makes those legacy classes follow the new design system tokens immediately. Individual components can then be migrated gradually to `@tapizlabs/ui` primitives.
