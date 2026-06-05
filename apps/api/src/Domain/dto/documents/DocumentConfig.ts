/** Configurable PDF header (v1: text only; logo is a future "Coming soon" option). */
export interface HeaderConfig {
  universityName?: string;
  facultyName?: string;
  subjectName?: string;
  academicYear?: string;
}

/** Configurable PDF footer. The Tapiz stamp is always rendered and is not part of this config. */
export interface FooterConfig {
  customText?: string;
  showPageNumber?: boolean;
}
