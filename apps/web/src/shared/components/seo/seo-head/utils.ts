import { BASE_URL, DEFAULT_DESCRIPTION, DEFAULT_OG_IMAGE, SITE_NAME } from "./constants";
import type { SEOMetadata, SEOHeadProps } from "./types";

export function buildSeoMetadata({
  title,
  description = DEFAULT_DESCRIPTION,
  ogImage = DEFAULT_OG_IMAGE,
  canonical,
}: SEOHeadProps): SEOMetadata {
  return {
    fullTitle: title ? `${title} | ${SITE_NAME}` : `${SITE_NAME} | Tapiz Labs`,
    description,
    ogImageUrl: `${BASE_URL}${ogImage}`,
    canonicalUrl: canonical ? `${BASE_URL}${canonical}` : undefined,
  };
}
