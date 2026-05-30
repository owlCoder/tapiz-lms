export interface SEOHeadProps {
  title?: string;
  description?: string;
  ogImage?: string;
  canonical?: string;
  noIndex?: boolean;
}

export interface SEOMetadata {
  fullTitle: string;
  description: string;
  ogImageUrl: string;
  canonicalUrl?: string;
}
