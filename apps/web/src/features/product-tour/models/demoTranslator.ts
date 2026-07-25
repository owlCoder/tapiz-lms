/**
 * The subset of i18next's `t` the mock builders need. Declared locally so the models stay plain
 * data factories (no react-i18next import) while still resolving every label through the active
 * locale — the tour is a public marketing page, so hardcoded English would show to every visitor.
 */
export type DemoTranslator = (key: string, options?: Record<string, unknown>) => string;
