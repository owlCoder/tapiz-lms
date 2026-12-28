# Design guide

The look of Tapiz LMS. Follow it for every new screen and every screen you change.
The full sheet, with colors and examples (in Serbian), is [design/design-system.png](design/design-system.png).

## Principles

1. **Time first.** The reader sees where they are in the term and what comes next.
2. **What is happening now comes before statistics.** At most one accent card per screen.
3. **Lists, not card grids.** A row with a date or a face on the left and one action on the right.
4. **Flat and quiet.** A 1px line, one soft shadow, color only when it means something. No
   watermarks or decorative shapes.

## Tokens

Defined in `packages/ui/src/theme.css`. Never write a hex value in a component.

| Role | Light | Dark | Use |
| --- | --- | --- | --- |
| page | `#f5f6f7` | `#0e0f10` | `bg-ink-100` |
| surface | `#ffffff` | `#17181a` | `bg-ink-200` |
| sunk | `#eaecee` | `#25272a` | `bg-ink-300`: tab tracks, tiles |
| line | `#e0e3e7` | `#2e3033` | `border-border` |
| text | `#101112` | `#f1f2f5` | `text-txt-1` |
| muted | `#525866` | `#a6abb5` | `text-txt-3` |
| accent | `#3d5a80` | `#4c6d99` | `--tapiz-accent`: fills and selected markers |
| on accent | `#ffffff` | same | `--tapiz-on-accent`: all text and icons on an accent fill |
| accent light | `#b4cae6` | same | `--tapiz-accent-light`: the accent as text or an icon on ink |
| violet | `#4f3fc4` | `#b6a9ff` | exams (`text-cat-violet`) |
| orange | `#963a09` | `#ff9f6b` | deadlines and warnings (`text-signal-400`) |
| red | `#b42318` | `#ff8b82` | delete and errors |

Inside an accent block the text is `--tapiz-on-accent` (white, ink on lime). The main action there is
a button in that color with accent text, and the lesser ones are outlines.

### Accent choice

The reader picks the accent in the account menu or in settings: Steel (default), Lime (Stative),
Teal, Forest, Plum, Graphite. Only the accent changes. Therefore:

- A fill is `--tapiz-accent` with `--tapiz-on-accent` on it.
- Accent-colored text, icons, borders and focus on page surfaces use `--tapiz-accent-text`.
  `--tapiz-accent` there is unreadable with lime on white.
- `--tapiz-accent-light` is the accent on ink surfaces.
- A new accent is one block in `theme.css`, one entry in `shared/hooks/useAccent.ts`, its swatch and
  its boot splash color in `apps/web/index.html`. Check every text pair for 4.5:1.

- Radius: 6px marks, 10px buttons and fields, 14px cards, full for chips.
- Shadow: `--tapiz-card-shadow` (none in dark). No offset shadows, no thick outlines.
- Spacing: 4, 8, 12, 16, 24, 32.
- Type: Geist and Geist Mono (numbers). Screen title 24/700, block title 16/600, text 14, metadata 12.

## Components (`@tapizlabs/ui`)

| Need | Use |
| --- | --- |
| A block of a page | `Panel` |
| A line in a block | `ListRow`, with an icon tile or `Avatar` as `lead` |
| The accent action | `Button variant="primary"`, one per block |
| The one dark action | `Button variant="inverse"` |
| Everything else | `Button variant="secondary"` or `"ghost"`, always with an icon and a label |
| Switching views | `SegmentedTabs` |
| Dialogs | `BaseModal`, `ConfirmDialog` |
| Nothing to show | `EmptyState` |

Do not override their geometry from a page. If something does not fit, change the component.
Tables are quiet by default: small uppercase headers on the surface color, no zebra stripes.

### Empty states

A bare sentence is not an empty state. `EmptyState` draws a waiting row with the icon of what is
missing, a short title, one line saying how it fills up, and at most one action that fills it.
In a panel or dialog use `size="compact" surface={false}`; for one empty day or row use
`size="inline"`. A list narrowed by a search or filter offers to clear it.

## Motion

One curve (`--tapiz-ease`), 140ms for color, 220ms for surfaces, nothing over 320ms and no bounce.
A popup opens from its button (`tapiz-pop`), a dialog rises (from the bottom edge on phones), a page
fades up once. Loaders wait 150ms before showing, so a fast answer does not flash. Every new
animation is off under reduced motion.

## Selected rows

The open row of a list is solid on light. On dark it is a raised surface with a short accent marker
(`.tapiz-list-selected`): a solid white row washes out the badges inside it.

## Public pages

Sign-in, registration and shared-link pages end with `PublicFooter`: one row of plain text links
and the maker line, with no card, border or pills. Site pages (`SiteLayout`) have the floating
header, a flat page header card and the site footer. The maker is always `MakerLine`, quiet text
at the very bottom; in a footer it also carries the rights sentence. The license is named only in the legal text, the FAQ and `LICENSE`, never in a
footer.

The product demo is a section of the landing page (`/about#demo`), not a page of its own. Long
text (terms, privacy, change history) is one card whose parts are separated by lines, not a stack
of cards.

The public header has one preferences button (theme, accent, language, accessibility, system
status) that opens the same popup as the account menu in the app. The status page follows Gatus:
one card for the overall state, then groups of components, each card with its badge, response time
and the strip of the last 40 checks.

## Logo

An open book whose two pages also read as a check mark, in one colour on a tile: white on ink, and
inverted in the dark theme. Source: `apps/web/public/icon.svg`; in React use `LmsMark`. Mail uses
`public/email-logo.png`, rendered by `apps/web/scripts/generate-og-image.mjs`.

## Text

- Say what the screen does, concretely. "Teachers take attendance and enter points", not
  "The whole semester in one place". No slogans.
- Short headings without a second line of explanation. A subtitle only when it adds a fact.
- Every string goes through i18n in all five languages. No long dashes.

## Navigation

- One top bar (`shared/components/layout/shell`), no sidebar and no page footer. Brand, the menu,
  search, and the account at the far right.
- The overview is a link; every section is a tab that opens a menu. Every page is listed, never
  behind "More". A long menu is split into named columns (`section` in `config/navConfig.ts`);
  a section with more than about eight pages becomes its own tab.
- The tab of the open page is solid (`--tapiz-selected`). A count on a tab means work is waiting.
- The account is a narrow popup under the initials, one line per entry: name and role; settings
  and what's new; theme (icon tabs in the line), language and "About"; sign out. Language and
  "About" (website, support, legal pages, "Powered by", version) open inside the popup with a way
  back.
- Below 1024px: brand, search, help and account on top, four actions and "Menu" in the bar at the bottom.
- Every tab, segmented control and filter chip has an icon beside its label.
- On a phone, tabs stay on one line that scrolls sideways; they never stack into rows.

## Search

`features/search`, opened with Ctrl K. A field, one row of filters by kind (pages, subjects,
students, actions) and, before anything is typed, every page side by side under its menu. Matches
are a list with the menu path or code under the name. Matching ignores diacritics. A new record
kind is added in `hooks/useSearchRecords.tsx`.

## Help

Every signed-in page has a "Help" button (`features/help`). The violet card walks through the page
and outlines the part it speaks about. There is no separate user guide.

- A page's steps are one line in `models/pageHelp.ts`, their text in the `help` namespace.
- A step points at a `data-help` mark. `PageHeader` (`title`, `actions`), `SearchInput` (`search`)
  and `SegmentedTabs` (`tabs`) carry theirs; `table` finds a plain table. A step whose part is not
  on screen is left out.
- A new page gets its steps in the same change.

## What's new

A dialog of slides, one change each: a drawing, a title and two lines. It opens once per release
(`features/whats-new`, data in `public/changelog.json`).

## The subject of a page

The subject is chosen in the top bar, not on the page. A page that works on one subject offers its
list with `useSubjectSwitcher` (`AssistantSubjectTabs` and `SubjectSelector` already do) and the bar
shows it beside the logo. The choice is shared by all pages. Where acting on the wrong subject
matters, such as taking attendance, the page also names the subject.

## Pages about one record

`/courses` is the reference.

- `ScreenTitle` (title, one fact, the actions of the page), then the list on the left and the
  chosen record on the right. On phones one of the two shows, with a way back.
- The record starts with what it is (name, facts as chips) and what can be done with it. Its parts
  are tabs, each a `Panel` of rows.
- Adding to a list happens in a `BaseModal`, not in a second list on the page: rows to tick on the
  left, what is chosen on the right, one action with the count in the footer.
- A list that can be acted on in bulk has a checkbox per row; choosing turns the column header into
  a solid bar with the actions. Columns order the list when pressed.
- Forms are dialogs, not side panels. A long form is split into titled groups; a setting is a line with its
  name on the left and the control on the right (`Stepper` for small numbers).
- A confirmation says what happens and what is kept. Its button names the action.
- Redesigning a page includes every dialog it opens.
- A dialog has no tabs: its fields are titled groups, two columns on a wide screen, one on a phone.
- A date or time is `shared/components/ui/date/DateTimeField`, never the browser's own control.
- Filters are a search field with `FilterChip`s under it.

## Lists of records

No data tables on screens people use on a phone: a list is a `Panel` whose rows draw their own top
line. Shared building blocks in `shared/components/ui`:

- `ScreenTitle`: the first line of a page, with its actions.
- `PersonRow` for people, `EntityRow` for named records (a mark, a name, a line, a menu).
- `FormDialog`: fields, then cancel and save. Enter saves.
- `StatTiles`: a few numbers in one card.

Row actions live in an `ActionMenu`. A list that comes from another service also says when that
service does not answer (`features/storage-admin/components/StoragePanel.tsx`), so an outage does
not read as "there is nothing".

## Editors that work like office programs

The score sheet, documents and presentations are laid out as Excel, Word and PowerPoint, so
nobody has to learn them anew. They keep our palette.

- A title bar: back, the file's icon and name with its save state, undo and redo, search, and the
  main action on the right.
- One ribbon (`shared/components/ui/ribbon`) with named groups. There are no ribbon tabs: what does
  not fit into one row belongs in the pane beside the sheet or in the menu.
- A status bar at the bottom with the position (row, page, slide) on the left and zoom on the right.
- The sheet tabs under the score sheet are the one exception to "no tabs": they switch files of
  one workbook, as in Excel.
- The start screen offers new files as tiles across the top, with the existing ones below.

## Settings

One page, everything changed where it stands: the account across the top, then columns of
groups. No side menu and no sub-pages. Anything with more than one field opens in a dialog. On a
phone each group folds to its title.

## One page, one thing

No tabs on a page. Two kinds of content are two pages, each with its own menu row. A long page is
replaced by a layout that fits the screen and scrolls inside its boxes.

- **List and detail** for records that are opened and worked on (question banks, quizzes, practical
  tasks, exam terms, the grading queue, materials): `ListDetail` with `SelectList` on the left and
  `DetailPane` on the right. The first record is open on a wide screen; a phone shows the list until
  one is chosen. What used to open in a large dialog goes into the detail pane.
- **Gallery and editor** for things that are drawn or written (presentations, documents).
- **Builder** for assembling something from parts (exam assembly): a title bar with the one primary
  action, the source on the left and the result on the right.

## Overview screens

Built by day, not by week: a term has no fixed length. The teacher's overview
(`features/overview`) is the reference; the student's (`features/student-home`) follows it.
Shared day components are in `shared/components/ui/days`.

1. Greeting, date and the actions of the day.
2. A strip of two weeks, one cell per day, with at most two things named in each.
3. "What's next": the chosen day, then the next days that have something, as time, colored bar,
   title and one button or count.
4. Beside it: the accent card for the most used action, what waits as number tiles (the first on
   ink), and one row per subject.

Show only what the app knows. There is no class timetable, so days show sessions that were held,
office hours, exams, deadlines and days off, not future classes.

The manager's and the administrator's first screens start with `DayTitle` and a row of
`FigureLink`s (a number that opens the list it counts), then what needs attention. They do not
repeat the menu as cards.

## Management screens

For the responsible person of a faculty and the administrator, who work from a computer.

- **Accounts** (students, teaching staff, responsible persons): `Directory`
  (`shared/components/ui/directory`), a table with the chosen person beside it.
- **Structure** (departments, institutions): the units on the left, everything that belongs to the
  chosen one on the right. The first one is open on a wide screen. A figure that only describes a
  unit lives there, not on a page of its own.
- **Records over time** (the activity record): filters in a rail on the left, records grouped by
  day on the right, one line each with the time, a tone dot and a translated name of the action.
- **Assigning** (subjects to a department, staff to a chair): one dialog, what is assigned on the
  left and what can be added on the right.
- **Storage**: two pages, usage and rules; the change history is a dialog on the rules page.
