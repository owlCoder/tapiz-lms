// Auto-generated feature barrel. Keep exports explicit to avoid TS2308 name collisions.
export { AdminNewsPostsSection, NewsComposer, NewsPostCard, NewsCard, NewsDetail, NewsListSkeleton, NewsStateMessage } from "./components";
export { useAdminNewsManager } from "./hooks";
export type { NewsPostType, NewsPost } from "./models";
export { newsService } from "@tapizlabs/sdk/resources/news/newsService";
export { toAdminNewsErrorMessage, prepareEditorMarkdown, hydrateEditorMarkdown, compressImageToDataUrl, renderMarkdownToHtml, NEWS_LOCALE_MAP, NEWS_TAG_CLASS, extractFirstImage, getFallbackImageClass, previewSummary } from "./utils";
