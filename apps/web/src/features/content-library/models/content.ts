import type { ContentType } from "@tapizlabs/sdk/content-library";

export const CONTENT_TYPES: ContentType[] = ["document", "deck", "form", "material", "quiz", "practical_activity"];

export function referenceKey(reference: { contentType: ContentType; contentId: number }) {
  return `${reference.contentType}:${reference.contentId}`;
}
