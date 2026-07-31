/*
 * Kept as a named module so existing call sites do not change, but the
 * content shape is gone: every in-flight region now renders the one shared
 * loading state instead of a bespoke grey mirror of the layout.
 */
import { PageLoadingState } from "../PageLoadingState";

/**
 * `count`/`rows` are still accepted and ignored: the loading state no longer
 * mirrors content shape, so there is nothing for them to size. Keeping them in
 * the signature avoids touching every call site for a value that does nothing.
 */
export function SkeletonChart() {
  return <PageLoadingState size="compact" />;
}
