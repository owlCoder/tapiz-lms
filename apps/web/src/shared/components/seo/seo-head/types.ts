export interface SEOHeadProps {
  title?: string;
  description?: string;
  ogImage?: string;
  canonical?: string;
  noIndex?: boolean;
  type?: "website" | "article";
  imageAlt?: string;
  publishedTime?: string;
  modifiedTime?: string;
  structuredData?: Record<string, unknown>;
}

export interface SEOMetadata {
  fullTitle: string;
  description: string;
  ogImageUrl: string;
  canonicalUrl?: string;
}
