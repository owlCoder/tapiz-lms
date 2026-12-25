export const RELEASE_CONTENT_TYPES = ["material", "post", "form", "quiz", "practical", "document", "deck"] as const;
export type ReleaseContentType = (typeof RELEASE_CONTENT_TYPES)[number];

export interface ReleaseContentOption {
  contentType: ReleaseContentType;
  contentId: number;
  subjectId: number;
  title: string;
}

export interface ReleaseCalendarEntry {
  id: number;
  contentType: ReleaseContentType;
  contentId: number;
  subjectId: number;
  title: string;
  releaseAt: Date;
  createdByUserId: number;
  updatedByUserId: number;
  createdAt: Date;
  updatedAt: Date;
}
