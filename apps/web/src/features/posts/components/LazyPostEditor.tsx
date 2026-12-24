import { lazy, Suspense, type ComponentProps } from "react";

// The editor pulls in Tiptap and ProseMirror. Post lists render it only once a post is expanded or
// being written, so it is fetched then and stays out of the student home page.
const PostEditor = lazy(() => import("./PostEditor").then((m) => ({ default: m.PostEditor })));

export function LazyPostEditor(props: ComponentProps<typeof PostEditor>) {
  return (
    <Suspense fallback={<div className="min-h-12 animate-pulse rounded-xl bg-ink-300/60" aria-busy="true" />}>
      <PostEditor {...props} />
    </Suspense>
  );
}
