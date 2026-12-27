# Tapiz LMS public pages

Neutral greys, ink and steel blue from the app's theme (`@tapizlabs/ui`) and Geist for all text. Examples show
dated days (`ExampleAgenda`), never a numbered week: a semester has no fixed length. Every button and link that acts carries an icon next to its
text.

- `components/site` is the frame: `SiteLayout` (header, footer, back to top), `PageHero` (the ink
  panel a subpage opens with), `SectionTitle`, `SiteButton` and `CtaBand`. Styles are in
  `styles/site.css`.
- `components/home` holds the landing sections (`styles/home.css`). Figures in the drawings are
  invented.
- `styles/documents.css` covers the legal pages and the change history. The status, news,
  institutions and demo pages keep their styles in their own feature folder.
- Pages opened from a shared link use `shared/components/ui/PublicPageShell` and `PublicNotice`.
