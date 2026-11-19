# Changelog

All notable changes to `@tapizlabs/ui` should be documented in this file.

The format is based on Keep a Changelog. Since 3.2.0 (2026-10-16) the package is private to the `tapiz-lms` monorepo and is not published to npm; version numbers are internal bookkeeping.

## [Unreleased]

### Fixed
- `Select`: an `<option>` without a `value` uses its text as the value, as a native select does. They all got `""` before, so every such option showed as selected (enrollment year in the add/edit student panels).

### Added
- `ActionMenu.onOpen`: request optional menu data only when its trigger opens it, including keyboard activation.
- `Button variant="ghost-danger"`: neutral at rest, warn tone on hover/focus. For destructive actions repeated on every row of a table or card list, where a full red button per row turns the whole column red.
- `--color-cat-violet`: a categorical data hue (fourth series color) so categories such as session types do not borrow status colors. Not for interface chrome.
- `--color-warning` (amber caution tone; dark `#ffb800`, light `#b45309`), so `bg-warning`/`text-warning`/`border-warning` utilities exist. `--tapiz-warning` now derives from it. Several app screens already used these classes and rendered nothing.
- Overlay surface utilities `tapiz-backdrop`, `tapiz-dialog`, `tapiz-dialog-head` and `tapiz-dialog-foot`: the card recipe (card radius, hairline card border, card shadow) for dialogs and panels, a quiet accent glow on the header band and a muted footer band.

### Changed
- `tapiz-icon-tile` sets the color of the icon inside it. Dialog and panel headers passed icons with a muted text class (`text-txt-3`), which put grey on the ink tile and made the glyph almost invisible.
- Dark palette: the ink ramp, borders and secondary text are neutral black/graphite instead of blue navy. The blue accent stays for links, focus, charts and small highlights.
- Dark theme: the PageHeader/hero glow is halved (accent 8%, signal 4%), edge glyphs are monochrome ink (6% / 4%) instead of the accent, and the interactive card hover border is ink instead of accent.
- `btn-secondary` and `Button variant="outline-secondary"` use new `--tapiz-btn-secondary-bg` / `--tapiz-btn-secondary-bg-hover` tokens: on dark they sit one step above the surface (they read as holes in dialog footers before); light is unchanged.
- Dark `--color-tint-lavender` is a neutral ink tint and `--color-icon-bg` is set in the palette blocks (the 2.x purple value from `tailwind-theme.css` was winning).
- `SidePanel` edge glyphs moved to the empty bottom-right of the body and the header corner, so they no longer peek out beside list rows.
- `InfoBanner` `warn`/`lock` and `MetricCard` `warning` use the amber warning tokens; the `EmptyState` error tile uses a red tint. They borrowed the signal ramp, which is teal in the current palette, so warnings read as success.
- Dark PageHeader/hero glow: the bottom-left signal (teal) glow is replaced by a faint neutral light.
- `--tapiz-info` / `--tapiz-info-soft` are neutral (secondary text and an ink tint) in both themes, so `Badge`, `StatusBadge`, `Alert`, `Callout`, `Timeline` and `InlineStatus` info variants read as interface labels instead of blue accents. `Badge` text size is rem-based (follows the accessibility font scale).
- Font sizes in components and `theme.css` (table headers, `.kicker`) are rem instead of px (`text-[11px]` → `text-[0.6875rem]`, 12px → `text-xs`), so they follow the accessibility font-scale setting.
- `Toast` sits on the raised dialog surface (`ink-200` + card border); on dark the plain surface token was the darkest layer and read as a hole over the page.
- Selected states are monochrome: `Select`'s chosen option uses `--tapiz-selected-soft` instead of the accent tint, the active `Tabs`/`ToggleGroup` underline uses `--tapiz-selected`, and `ThemeIconButton` hovers to ink. Dark `--tapiz-selected-border` is softer (15% instead of 22%).
- `BaseModal`, `ConfirmDialog` and `SidePanel` use the overlay utilities; icon tiles match `PageHeader` (44px, `rounded-xl`). `SidePanel` floats inside the viewport with a 12px inset and full card radius on desktop (full-bleed below `sm`).

## [3.2.0] - 2026-10-16

### Added
- Editorial layer from the Tapiz landing page, now shared by apps: `--tapiz-bg-frame`, `--tapiz-bg-sheet`, `--tapiz-panel-gradient`, `--tapiz-glass`, `--tapiz-glass-border`, `--tapiz-radius-sheet` and `--font-editorial`, with light and dark values derived from the ink ramp (skins restyle them).
- Utilities `tapiz-editorial-panel`, `tapiz-glass`, `tapiz-app-frame`, `tapiz-app-sheet` and `font-editorial`.
- Decorative edge-glyph tokens `--tapiz-glyph-color`, `--tapiz-glyph-opacity` and `--tapiz-glyph-opacity-soft`, with utilities `tapiz-glyph` and `tapiz-glyph-soft`.
- One card recipe: tokens `--tapiz-radius-card`, `--tapiz-card-bg`, `--tapiz-card-border`, `--tapiz-card-border-hover`, `--tapiz-card-shadow` and `--tapiz-card-shadow-hover`, with utilities `tapiz-card` and `tapiz-card-interactive` (hover lift for clickable cards).
- `tapiz-icon-tile` (ink icon tile, as on the landing page) and its tokens.
- `tapiz-table-head` and `tapiz-table-row` for raw tables that do not use `DataTable`.
- `tapiz-stagger`: children of a grid or list enter one after another (40 ms steps, capped at the 8th child).
- `--ease-editorial` (`cubic-bezier(0.22, 1, 0.36, 1)`) and the `ease-editorial` utility.
- `AccordionItem.actions`: interactive controls rendered beside the row toggle. The whole row stays clickable through a stretched `::after` layer on the toggle, and on narrow screens the actions wrap below the title.

### Changed
- `PageHeader` (default variant) renders as the editorial panel: inset gradient, glass icon tile and serif title. `variant="enterprise"` keeps the raised surface.
- `EmptyState` titles use the editorial serif.
- `PageHeader`'s second edge glyph moved to the bottom-right corner and is hidden below `sm`: at the old position it ran through the subtitle. Light-theme glyph opacity settled at 12% / 7.5%.
- Edge glyphs in `PageHeader`, `EmptyState`, `SidePanel`, `BaseModal` and `ConfirmDialog` use the glyph tokens. In the light theme they were the accent at 4 to 8% opacity on white and practically invisible; light now uses an ink tone at a higher opacity, dark is unchanged in feel.
- Every `--animate-*` entrance uses `--ease-editorial` with no spring overshoot. With the OS `prefers-reduced-motion` setting, entrance animations are disabled (spinners keep running).
- `tailwind-theme.css` carries the same `--animate-*` values and `count-up`/`scale-in`/`bounce-in` keyframes as `theme.css`. It still had the 2.x spring curves, and since Tailwind consumers resolve `animate-*` from it, the editorial motion never reached them.
- Entrance animations fill `backwards` instead of `both`. Each one ends on the element's natural state, and a retained `transform` was overriding the `tapiz-card-interactive` hover lift, drag-and-drop transforms and the containing block of fixed-position children.
- `SegmentedTabs`: the sliding indicator follows the active tab's row (top and height, not only left and width) and re-measures when the tabs wrap or the container resizes. On narrow screens it used to stretch across both rows.
- `EmptyState` sits on the `tapiz-card` surface. `Surface radius="xl"` uses the card radius, border and shadow.
- `SidePanel` and `BaseModal` header icon tiles are ink.
- `SegmentedTabs` slides an ink indicator under the active tab.
- `DataTable` renders as a card, defaults to `striped={false}` and uses the table head/row utilities.
- `input-field` focus: ink border with a soft halo.
- Buttons and inputs share `--tapiz-radius-control` (10px). `btn-primary` uses Inter 600 with a soft layered shadow (`--tapiz-btn-primary-shadow`), an accent-tinted hover and a 0.98 press; `btn-secondary` has a hairline card border; `btn-danger` and every tone variant (`success`, `warning`, `info`, `muted-primary`, `outline-danger`, `outline-success`) are tinted (soft fill + hairline border) instead of bare outlines; `ghost` hovers to the muted surface instead of an accent border.
- `PageHeader` default surface is `tapiz-page-header` (card fill, `--tapiz-header-bg` accent/signal glow, hairline border, card shadow) with an ink icon tile aligned to the title and one soft corner glyph. `tapiz-editorial-panel` (dashboard heroes) uses the same surface; the landing page keeps its own gray gradient.
- `InfoBanner` `info` variant is neutral: muted surface, hairline border, secondary text and an accent icon.
- Dark theme: `tapiz-icon-tile` uses `--tapiz-tile-bg/fg/border` (a raised ink tile with a light glyph) instead of the solid white inverse square; light keeps the ink tile. Active tabs, chips and the scan button keep the strong `--tapiz-icon-tile-*` pair.
- `EmptyStateGlyph` has its own `--tapiz-empty-glyph-opacity` (0.7 dark / 0.45 light) instead of the faint edge-glyph `tapiz-glyph` opacity, so the empty-state icon is clearly visible on dark.
- **Breaking: color skins removed.** `TAPIZ_SKINS`, `TAPIZ_SKIN_IDS`, `applyTapizSkin`, `clearTapizSkin` and the `html[data-skin]` blocks are gone. The former Ocean palette is now the only palette (`html:root` blocks in `theme.css`).
- Icons: `Contrast`, `LayoutDashboard`, `Rows3`.
- Monochrome chrome: `--tapiz-selected`, `--tapiz-selected-fg`, `--tapiz-selected-soft`, `--tapiz-selected-border`. Switch, Checkbox, RadioButton, Pagination, Stepper, FileDropzone, ActionMenu, Badge (default), EmptyState glyph, ConfirmDialog and InfoBanner no longer use the accent; `StatusBadge` `active` is the success tone.
- `LandingNavbarShell` theme toggle is a round sun/moon icon button (same control family as the navbar icon buttons) instead of a sliding switch.
- Disabled `btn-primary` renders as an inactive muted control instead of a 40% inverse fill (a muddy gray slab on dark).
- `Accordion` no longer renders `meta` and the title inside one wide button; the row is a flex container with the toggle, optional `actions` and `meta`. Consumers that put buttons inside `title` should move them to `actions` (nested buttons are invalid HTML).

### Internal
- The package is `"private": true` and is no longer published to npm (`publishConfig` and `prepublishOnly` removed).
- The package source now lives in the `tapiz-lms` monorepo as the `packages/ui` workspace. `scripts/build-assets.mjs` resolves `@fontsource-variable/inter` through Node so the build works when dependencies are hoisted.

## [3.0.29] - 2026-07-26

### Added
- `icons/index.ts` gains `Unlock`, for unlock affordances alongside the existing `Lock` (deck locking in `tapiz-lms`).
- `icons/index.ts` gains `Circle`, `Square`, `Triangle`, `Minus` and `Type` lucide re-exports. Like the `Play`/`ChevronsUp`/`ChevronsDown` additions in 3.0.27, these were already consumed by `tapiz-lms` (slide toolbar shape picker, line tool, zoom-out control, text-element inspector) but had never been published, so a clean install could not resolve them. `Type` was previously exported only under its `TextIcon` alias; it is now available under both names.

## [3.0.27] - 2026-07-26

### Added
- `icons/index.ts` gains `Maximize` and `Minimize` lucide re-exports, for enter/exit full-screen affordances (full-screen editing toggles).
- `icons/index.ts` gains `Play`, `ChevronsUp` and `ChevronsDown` lucide re-exports. These were already consumed by `tapiz-lms` (slide toolbar: start slideshow, bring to front / send to back) but had never been published, so a clean install of `@tapizlabs/ui@3.0.26` could not resolve them.

## [3.0.26] - 2026-07-25

### Added
- `icons/index.ts` gains `Pin` and `PinOff` lucide re-exports, for pin/unpin affordances (pinned announcements, prioritised list rows).

## [3.0.22] - 2026-07-22

### Changed
- `ConfirmDialog` footer actions now sit in a dedicated sticky bar (`border-t`, `bg-ink-200/92`, matching `SidePanel`'s footer treatment) instead of inline with the body content; both buttons are equal-width (`w-1/2`), confirm always uses `primary` (theme-aware, no separate danger-outline styling), cancel uses `secondary` instead of `ghost`, and confirm now renders first (left) with cancel second (right).
- `icons/index.ts` gains `PenLine`, `Quote`, `Scale` lucide re-exports.
- `LandingNavbarShell` now supports an optional `dropdown`/`dropdownMobile` per nav item for a mega-menu-style disclosure panel (desktop hover/click with a close-delay to allow pointer transit onto the panel; mobile renders as an inline expandable disclosure inside the drawer).

## [2.3.20] - 2026-07-22

### Changed
- `PageHeader` now provides the canonical authenticated-page composition with an icon tile, title/subtitle/action stack, optional right-side `aside`, soft surface, and thematic edge graphics.
- `InfoBanner`, `EmptyState`, `ErrorState`, and `SidePanel` now share the rounded, softer-border application style and readable 13 to 14px supporting typography.
- `EmptyState` now accepts an optional `action` and `size`; `SidePanel` derives subtle background graphics from its icon.
- `Button` sizes now use fixed DS heights, and `SegmentedTabs` shares the same compact/standard height scale so adjacent controls align without consumer overrides.
- `ActionMenu` now uses the canonical compact menu surface with softer borders, icon tiles, danger grouping, active-trigger feedback, reduced default width, and scale-in motion.
- `BaseModal` and `ConfirmDialog` now share the canonical rounded overlay surface, thematic edge graphics, readable typography, DS-sized actions, scroll locking, focus containment, Escape handling, and focus restoration.
- `Surface` now accepts a semantic `radius` (`md`, `lg`, or `xl`) so page cards can use canonical geometry without local utility overrides.
- `EmptyState` now supports a canonical `split` page layout with a supporting rail and stronger thematic edge graphics.

## [2.3.11] - 2026-07-20

### Fixed
- `LandingNavbarShell` mobile menu now opens full-screen (`inset: 0`, no max-height cap) instead of a short dropdown-style panel anchored under the header, matching the LMS landing page's mobile drawer UX. Blur/backdrop-filter on the drawer is unchanged.

## [2.3.0] - 2026-07-12

### Removed
- **Breaking:** `LogoMark` component removed (`src/components/icons/LogoIcons.tsx` deleted, export dropped from `src/components/icons/index.ts`). Every product now owns its brand glyph as a local `EcosystemLogoMark` component instead of importing a shared one — already ported in `tapiz-lms`, `tapiz-boards`, `tapiz-cloud-status`, `tapiz-sentinel`. Consumers still pinned to `^0.x`/`^2.2.x` ranges are unaffected; only a `^2.3.0`+ upgrade picks this up.

## [2.2.0] - 2026-07-10

### Added
- Four more predefined skins: `graphite` (neutral gray + steel accent), `sand` (warm desert + terracotta), `crimson` (ruby accent + gold signal), `aurora` (mint accent + violet signal) — 8 skins total including default Ink & Ember

## [2.1.0] - 2026-07-10

### Added
- **Predefined skins**: `theme.css` ships `data-skin` palette overrides (`ocean`, `forest`, `rose`) that re-color the primitive ramps in both light and dark mode; no attribute = default Ink & Ember. Apply with `applyTapizSkin(id)` / `clearTapizSkin()`; picker metadata (ids + preview swatches) exported as `TAPIZ_SKINS` / `TAPIZ_SKIN_IDS` with `TapizSkinId`/`TapizSkin` types
- `Palette` lucide icon re-export

### Changed
- `theme.css` semantic tokens now derive fully from the primitive ramps (`--tapiz-bg-surface-inverse`, `--tapiz-text-inverse`, `--tapiz-accent-contrast`, `--tapiz-bg-overlay`, `--tapiz-bg-surface-raised`, and the whole light block) — same resolved values as before, but skins only need to override primitives

### Added
- npm-ready README with package setup, exports, examples, and publishing guidance
- shared support for landing icon exports such as `Star`, `AppleIcon`, and `GooglePlayIcon`

## [0.2.9] - 2026-06-13

### Added
- `LogoMark` gains a `"playground"` variant — Tapiz "T" with a shell prompt `>_` glyph (chevron in signal yellow, white cursor) for the Tapiz Playground product

### Changed
- shared `Button` accepts icon component references in addition to rendered nodes
- shared `ConfirmDialog` supports both `description` and compatibility `message` props
- consumer apps are now migrated to shared theme, fonts, and shared UI primitives

## [0.2.6] - 2026-06-12

### Fixed
- `PasswordInput` inner input no longer renders its own focus signal bar; the wrapper's `focus-within` signal stays at the field's left edge even when the wrapper has extra padding (e.g. `pl-10` for an inline icon)

## [0.2.5] - 2026-06-12

### Fixed
- `PasswordInput` reveal toggle now works: an Eye/EyeOff icon button switches the input between password and text (previously a static "Show" label with no behavior)

## [0.2.4] - 2026-06-12

### Added
- `theme.css`: `html.theme-switching` transition guard — apps add the class on `<html>` during a theme toggle (and remove it a frame later) to switch the theme instantly instead of per-element transition lag
