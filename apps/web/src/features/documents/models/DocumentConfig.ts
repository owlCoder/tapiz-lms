/** Configurable PDF header (v1: text only). */
export interface HeaderConfig {
  universityName?: string;
  facultyName?: string;
  subjectName?: string;
  academicYear?: string;
}

/** Configurable PDF footer. The Tapiz stamp is always rendered and is not configurable. */
export interface FooterConfig {
  customText?: string;
  showPageNumber?: boolean;
}
