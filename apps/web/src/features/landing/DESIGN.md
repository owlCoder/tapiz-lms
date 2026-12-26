# Tapiz LMS public pages

The landing page, legal pages, status, changelog, product tour and integration page share the
tokens of the app (`@tapizlabs/ui` theme): paper and ink, lime for the one action that matters,
Geist for all text. Every button and link that acts carries an icon next to its text.

- `styles/effects.css` holds the older `.lp-page` rules; the "Stative look" block at its end
  overrides fonts, radii and panels.
- `components/navbar` and `components/footer` are the shared header and footer.
- The landing page itself is `pages/public/LandingPage.tsx` with `landing-page.css`.
