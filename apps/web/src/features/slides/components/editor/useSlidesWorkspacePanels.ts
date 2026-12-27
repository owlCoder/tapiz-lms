import { useCallback, useState, type RefObject } from "react";

export interface SlideCreateTarget { subjectId: number; folderId: number | null; }
export interface PendingSlideTemplate { deckId: number; templateId: string; }

export function useSlidesWorkspacePanels(workspaceRef: RefObject<HTMLElement | null>) {
  const [leavingEditor, setLeavingEditor] = useState(false);
  const [presenting, setPresenting] = useState(false);
  const [presentationStartIndex, setPresentationStartIndex] = useState(0);
  const [presentationPortalTarget, setPresentationPortalTarget] = useState<HTMLElement | null>(null);
  const [galleryMode, setGalleryMode] = useState<"apply" | null>(null);
  const [creating, setCreating] = useState(false);
  const [createTarget, setCreateTarget] = useState<SlideCreateTarget | null>(null);
  const [browserLocation, setBrowserLocation] = useState<{ subjectId: number; folderId: number | null } | null>(null);
  const [pendingTemplate, setPendingTemplate] = useState<PendingSlideTemplate | null>(null);

  const beginPresentation = useCallback((index: number) => {
    setPresentationStartIndex(index);
    setPresentationPortalTarget(document.fullscreenElement === workspaceRef.current ? workspaceRef.current : null);
    setPresenting(true);
    if (!document.fullscreenElement) void document.documentElement.requestFullscreen?.().catch(() => {});
  }, [workspaceRef]);

  const endPresentation = useCallback(() => {
    setPresenting(false);
    setPresentationPortalTarget(null);
  }, []);

  return {
    leavingEditor, setLeavingEditor, presenting, presentationStartIndex, presentationPortalTarget,
    galleryMode, setGalleryMode, creating, setCreating, createTarget,
    setCreateTarget, browserLocation, setBrowserLocation, pendingTemplate, setPendingTemplate,
    beginPresentation, endPresentation,
  };
}
