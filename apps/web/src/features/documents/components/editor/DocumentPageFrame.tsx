import { useTranslation } from "react-i18next";
import type { HeaderConfig, FooterConfig } from "../../models/DocumentConfig";

interface Props {
  pageNumber: number;
  pageCount: number;
  header: HeaderConfig;
  footer: FooterConfig;
}

/**
 * One visual A4 page frame: a white sheet with the configured header band at the top and footer band
 * at the bottom, mirroring what the PDF export draws. These frames are stacked behind the editor so
 * the document looks like discrete Word pages; the actual text flows over them in a single column.
 */
export function DocumentPageFrame({ pageNumber, pageCount, header, footer }: Props) {
  const { t } = useTranslation("documents");
  const headerLines = [header.universityName, header.facultyName, header.subjectName, header.academicYear]
    .filter((l): l is string => !!l && l.trim().length > 0);

  return (
    <div className="tapiz-doc-page">
      <div className="tapiz-doc-page-accent" />
      <div className="tapiz-doc-page-header">
        {headerLines.map((line, i) => (
          <div key={i} className={i === 0 ? "tapiz-doc-page-header-title" : undefined}>{line}</div>
        ))}
      </div>

      <div className="tapiz-doc-page-footer">
        <span className="tapiz-doc-page-footer-text">{footer.customText ?? ""}</span>
        {footer.showPageNumber && (
          <span className="tapiz-doc-page-footer-num">{t("editor.pageOf", { n: pageNumber, total: pageCount })}</span>
        )}
        <span className="tapiz-doc-page-stamp">{t("pdf.stamp")}</span>
      </div>
    </div>
  );
}
