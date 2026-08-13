import { useTranslation } from "react-i18next";
import * as Icon from "@tapizlabs/ui";
import type { DeckTemplate } from "../../templates/deckTemplates";
import { DecksLogoMark } from "./DecksLogoMark";

interface Props {
  templates: DeckTemplate[];
  importing: boolean;
  onCreate: () => void;
  onImport: () => void;
}

function ThemePreview({ template, compact = false }: { template: DeckTemplate; compact?: boolean }) {
  const { palette } = template;

  return (
    <div
      aria-hidden
      className={`relative aspect-video overflow-hidden border border-black/5 ${compact ? "rounded-lg" : "rounded-2xl shadow-2xl"}`}
      style={{ background: palette.background }}
    >
      <span
        className="absolute -right-[8%] -top-[20%] block size-[52%] rounded-full opacity-90"
        style={{ background: palette.soft }}
      />
      <span
        className="absolute left-[8%] top-[12%] block h-[7%] w-[20%] rounded-full"
        style={{ background: palette.accent }}
      />
      <span
        className="absolute left-[8%] top-[29%] block h-[10%] w-[57%] rounded-full"
        style={{ background: palette.ink }}
      />
      <span
        className="absolute left-[8%] top-[44%] block h-[5%] w-[42%] rounded-full opacity-55"
        style={{ background: palette.muted }}
      />
      <span
        className="absolute bottom-[12%] left-[8%] block h-[23%] w-[38%] rounded-lg"
        style={{ background: palette.surface }}
      />
      <span
        className="absolute bottom-[12%] right-[8%] block h-[23%] w-[38%] rounded-lg"
        style={{ background: palette.secondary }}
      />
    </div>
  );
}

export function DecksEmptyState({ templates, importing, onCreate, onImport }: Props) {
  const { t } = useTranslation("slides");
  const featured = templates.slice(0, 3);
  const heroTemplate = featured[0];

  return (
    <div className="relative flex min-h-0 flex-1 items-center justify-center overflow-hidden bg-ink-100 p-5 lg:p-8">
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 opacity-55"
        style={{
          backgroundImage:
            "radial-gradient(circle at 18% 20%, color-mix(in srgb, var(--color-primary-300) 10%, transparent), transparent 28%), radial-gradient(circle at 82% 78%, color-mix(in srgb, var(--color-primary-300) 7%, transparent), transparent 24%)",
        }}
      />

      <section className="relative w-full max-w-5xl overflow-hidden rounded-3xl border border-border/65 bg-ink-200/78 shadow-xl backdrop-blur">
        <div className="grid items-center gap-8 p-7 lg:grid-cols-[1.05fr_0.95fr] lg:p-9">
          <div className="text-left">
            <div className="mb-5 flex items-center gap-3">
              <span className="grid size-12 place-items-center rounded-2xl border border-primary-300/20 bg-primary-300/9 text-txt-1">
                <DecksLogoMark size={28} />
              </span>
              <div>
                <div className="text-3xs font-bold uppercase tracking-[0.12em] text-primary-300">
                  {t("workspace.kicker")}
                </div>
                <div className="mt-0.5 text-xs font-semibold text-txt-2">Tapiz Decks</div>
              </div>
            </div>

            <h2 className="max-w-xl font-display text-3xl font-bold tracking-tight text-txt-1">
              {t("workspace.startTitle")}
            </h2>
            <p className="mt-3 max-w-xl text-sm leading-6 text-txt-3">
              {t("workspace.noDeckSelected")}
            </p>

            <div className="mt-6 flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                onClick={onCreate}
                className="btn-primary flex h-11 items-center gap-2 px-5 text-sm"
              >
                <Icon.Plus size={16} />
                {t("workspace.create")}
              </button>
              <button
                type="button"
                onClick={onImport}
                disabled={importing}
                className="btn-secondary flex h-11 items-center gap-2 px-5 text-sm disabled:pointer-events-none disabled:opacity-50"
              >
                {importing
                  ? <Icon.RefreshCw size={16} className="animate-spin" />
                  : <Icon.Upload size={16} />}
                {importing ? t("actions.importArchiveBusy") : t("actions.importArchive")}
              </button>
            </div>

            <div className="mt-6 flex flex-wrap gap-2">
              {[
                { icon: <Icon.Palette size={13} />, label: t("workspace.themesIncluded") },
                { icon: <Icon.Monitor size={13} />, label: t("workspace.canvasIncluded") },
                { icon: <Icon.Pdf size={13} />, label: t("workspace.exportIncluded") },
              ].map((item) => (
                <span
                  key={item.label}
                  className="inline-flex items-center gap-1.5 rounded-full border border-border/55 bg-ink-100/55 px-2.5 py-1 text-3xs font-medium text-txt-3"
                >
                  <span className="text-primary-300">{item.icon}</span>
                  {item.label}
                </span>
              ))}
            </div>
          </div>

          {heroTemplate ? (
            <div className="relative mx-auto w-full max-w-md py-5">
              <div
                aria-hidden
                className="absolute inset-x-8 inset-y-4 rotate-3 rounded-2xl border border-border/50 bg-ink-300/70"
              />
              <div aria-hidden className="absolute inset-x-5 inset-y-7 -rotate-2 rounded-2xl bg-primary-300/7" />
              <div className="relative">
                <ThemePreview template={heroTemplate} />
              </div>
            </div>
          ) : null}
        </div>

        <div className="border-t border-border/50 bg-ink-100/35 px-7 py-5 lg:px-9">
          <div className="mb-3 flex items-end justify-between gap-4">
            <div>
              <h3 className="text-sm font-semibold text-txt-1">{t("workspace.featuredThemes")}</h3>
              <p className="mt-0.5 text-2xs text-txt-4">{t("workspace.featuredThemesHint")}</p>
            </div>
            <button
              type="button"
              onClick={onCreate}
              className="shrink-0 text-xs font-semibold text-primary-300 transition-opacity hover:opacity-75"
            >
              {t("workspace.exploreThemes")} →
            </button>
          </div>

          <div className="grid gap-3 sm:grid-cols-3">
            {featured.map((template) => (
              <button
                key={template.id}
                type="button"
                onClick={onCreate}
                className="group grid grid-cols-[6.5rem_1fr] items-center gap-3 rounded-2xl border border-border/55 bg-ink-200/65 p-2.5 text-left transition hover:-translate-y-0.5 hover:border-primary-300/25 hover:bg-ink-300/70"
              >
                <ThemePreview template={template} compact />
                <span className="min-w-0">
                  <span className="block truncate text-xs font-semibold text-txt-1">{template.name}</span>
                  <span className="mt-1 block truncate text-3xs text-txt-4 group-hover:text-primary-300">
                    {t("workspace.previewTheme")}
                  </span>
                </span>
              </button>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
