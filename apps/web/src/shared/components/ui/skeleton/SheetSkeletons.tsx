/*
 * Kept as a named module so existing call sites do not change, but the
 * content shape is gone: every in-flight region now renders the one shared
 * loading state instead of a bespoke grey mirror of the layout.
 */
import { PageLoadingState } from "./PageLoadingState";

/**
 * Renders nothing: on first load the sheet content below is waiting too, and its
 * loader speaks for the whole section. Drawing one here as well would put two on
 * screen for a single wait.
 */
export function SkeletonSheetTabs() {
  return null;
}

export function SkeletonSheetContent() {
  return <PageLoadingState />;
}
