import type { AxiosError } from "axios";

const DATA_IMAGE_REGEX = /(data:image\/[a-z0-9.+-]+;base64,[^)\s]+)/gi;

export function toAdminNewsErrorMessage(error: unknown): string | null {
  const ax = error as AxiosError<{ message?: string }>;
  return ax?.response?.data?.message ?? null;
}

export function prepareEditorMarkdown(markdown: string) {
  const imageDataById: Record<string, string> = {};
  const contentMarkdown = markdown.replace(DATA_IMAGE_REGEX, (dataUrl) => {
    const imageId = `existing-${Object.keys(imageDataById).length + 1}`;
    imageDataById[imageId] = dataUrl;
    return `image://${imageId}`;
  });

  return { contentMarkdown, imageDataById };
}

export function hydrateEditorMarkdown(contentMarkdown: string, imageDataById: Record<string, string>) {
  return contentMarkdown.replace(/\(image:\/\/([a-z0-9-]+)\)/gi, (match, imageId: string) => {
    const dataUrl = imageDataById[imageId];
    return dataUrl ? `(${dataUrl})` : match;
  });
}
