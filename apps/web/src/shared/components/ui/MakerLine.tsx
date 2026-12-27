import { useNamespace } from "../../../i18n/useNamespace";
import { PoweredBy } from "./PoweredBy";

/** Who stands behind the product, quietly: the mark, the name and the year; in a footer the rights too. */
export function MakerLine({ className = "", rights = false }: { className?: string; rights?: boolean }) {
  const { t } = useNamespace("common");
  const year = new Date().getFullYear();

  return (
    <p className={`m-0 flex flex-wrap items-center justify-center gap-x-2 gap-y-1 text-center text-xs text-balance text-txt-3 ${className}`.trim()}>
      <PoweredBy />
      {!rights && <span aria-hidden="true">·</span>}
      <span>{rights ? `© ${year}. ${t("footer.rights")}` : `© ${year}`}</span>
    </p>
  );
}
