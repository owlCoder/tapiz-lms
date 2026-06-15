/** Configurable PDF header (v1: text only; logo is a future "Coming soon" option). */
export interface HeaderConfig {
  universityName?: string;
  facultyName?: string;
  subjectName?: string;
  academicYear?: string;
}

export type FooterAlign = "left" | "center" | "right";
export type PageNumberFormat = "plain" | "withTotal" | "withLabel";

/** Configurable PDF footer. The Tapiz stamp is always rendered and is not part of this config. */
export interface FooterConfig {
  customText?: string;
  customTextAlign?: FooterAlign;
  showPageNumber?: boolean;
  pageNumberAlign?: FooterAlign;
  pageNumberFormat?: PageNumberFormat;
}

export type PageOrientation = "portrait" | "landscape";
export type PageSize        = "A4" | "Letter";
export type PageMargin      = "normal" | "narrow" | "wide";

/**
 * Page layout config for the editor preview and future PDF rendering.
 * Persisted as jsonb; page_config does NOT yet affect PDF output — that is a follow-up ticket.
 */
export interface PageConfig {
  orientation?: PageOrientation;
  size?: PageSize;
  margin?: PageMargin;
}
