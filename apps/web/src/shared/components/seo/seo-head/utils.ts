import { BASE_URL, DEFAULT_DESCRIPTION, DEFAULT_OG_IMAGE, SITE_NAME } from "./constants";
import type { SEOMetadata, SEOHeadProps } from "./types";

export function buildSeoMetadata({
  title,
  description = DEFAULT_DESCRIPTION,
  ogImage = DEFAULT_OG_IMAGE,
  canonical,
}: SEOHeadProps): SEOMetadata {
  const absoluteUrl = (value: string) =>
    /^https?:\/\//i.test(value) ? value : `${BASE_URL}${value.startsWith("/") ? value : `/${value}`}`;

  return {
    fullTitle: title ? `${title} | ${SITE_NAME}` : `${SITE_NAME} | Stative Software Solutions`,
    description,
    ogImageUrl: absoluteUrl(ogImage),
    canonicalUrl: canonical ? absoluteUrl(canonical) : undefined,
  };
}
