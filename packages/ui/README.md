# @tapizlabs/ui

The design system of Tapiz LMS: theme tokens, fonts and the React components the web app uses.
It is a workspace of this repository, used only by `apps/web`, and it is not published.

```bash
npm run build --workspace=@tapizlabs/ui      # tsup, theme files and fonts into dist/
npm run typecheck --workspace=@tapizlabs/ui
```

| Path | Content |
|---|---|
| `src/theme.css` | tokens, light and dark palette, component utilities |
| `src/components/` | React components, exported from `src/index.ts` |
| `src/components/icons/` | lucide re-exports and the brand glyphs |

Add a component here when more than one screen needs it, and delete it when nothing does.
