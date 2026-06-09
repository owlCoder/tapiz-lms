/** Configurable PDF header (v1: text only). */
export interface HeaderConfig {
  universityName?: string;
  facultyName?: string;
  subjectName?: string;
  academicYear?: string;
}

export type FooterAlign = "left" | "center" | "right";

/** Page-number rendering: `1`, `1 / 2`, or `Page 1 / 2`. */
export type PageNumberFormat = "plain" | "withTotal" | "withLabel";

/** Configurable PDF footer. The Tapiz stamp is always rendered and is not configurable. */
export interface FooterConfig {
  customText?: string;
  customTextAlign?: FooterAlign;
  showPageNumber?: boolean;
  pageNumberAlign?: FooterAlign;
  pageNumberFormat?: PageNumberFormat;
}
