import type { NewsPostType } from "../models";

const FIRST_IMAGE_REGEX = /!\[[^\]]*\]\(([^)\s]+)(?:\s+"[^"]*")?\)/i;

export const NEWS_LOCALE_MAP: Record<string, string> = {
  sr: "sr-Latn-RS",
  "sr-Cyrl": "sr-Cyrl-RS",
  en: "en-GB",
  hu: "hu-HU",
  fr: "fr-FR",
};

export const NEWS_TAG_CLASS =
  "inline-block px-2 py-0.5 rounded-full border border-primary-300 text-primary-300 font-semibold uppercase tracking-wide text-[0.68rem]";

export function extractFirstImage(markdown: string): string {
  const match = markdown.match(FIRST_IMAGE_REGEX);
  return match?.[1] ?? "";
}

export function getFallbackImageClass(type: NewsPostType): string {
  if (type === "maintenance") return "bg-gradient-to-br from-[#4f7ab7] to-[#5e8fd6]";
  if (type === "info") return "bg-gradient-to-br from-[#6f9e95] to-[#8fb7af]";
  return "bg-gradient-to-br from-[#7e74be] to-[#9388cc]";
}

export function previewSummary(summary: string): string {
  const value = summary.trim();
  if (value.length <= 170) return value;
  return `${value.slice(0, 167)}...`;
}
