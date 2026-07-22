import { useTranslation } from "react-i18next";
import { Surface } from "@tapizlabs/ui";

interface Props {
  logoSrc: string;
  facultyName?: string;
}

/** Mock simulation of where a faculty logo shows up in the app (top navbar + sidebar brand
 *  mark) — there's no real student-facing surface that renders `faculty.logoUrl` today, so this
 *  is a purpose-built approximation, not a reuse of a live component. */
export function FacultyLogoBrandPreview({ logoSrc, facultyName }: Props) {
  const { t } = useTranslation("admin");

  return (
    <div className="flex flex-col gap-4">
      <div>
        <p className="text-xs font-semibold text-txt-3 mb-1.5">{t("faculties.logo.previewNavbarLabel")}</p>
        <Surface radius="lg" padding="none" className="overflow-hidden border-border/50">
          <div className="flex items-center gap-2.5 px-4 py-2.5 border-b border-border bg-ink-100">
            <img src={logoSrc} alt="" className="h-7 w-auto max-w-10 object-contain" />
            <span className="font-display text-[14px] font-bold text-txt-1">
              {facultyName ?? "Tapiz LMS"}
            </span>
          </div>
          <div className="h-16 bg-ink-200/40" />
        </Surface>
      </div>

      <div>
        <p className="text-xs font-semibold text-txt-3 mb-1.5">{t("faculties.logo.previewSidebarLabel")}</p>
        <Surface radius="lg" padding="none" className="overflow-hidden border-border/50">
          <div className="flex items-center gap-2.5 px-4 py-3.5 border-b border-border">
            <img src={logoSrc} alt="" className="h-8 w-auto max-w-10 object-contain" />
            <span className="flex min-w-0 flex-col">
              <span className="font-display text-[15px] font-bold leading-tight text-txt-1">
                {facultyName ?? "Tapiz LMS"}
              </span>
            </span>
          </div>
          <div className="h-20 bg-ink-200/40" />
        </Surface>
      </div>
    </div>
  );
}
