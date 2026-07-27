import { useCallback, useRef, useState } from "react";

/** File-picker `accept` for each archive kind. */
export const TAPIZ_DOC_ACCEPT = ".tapizdoc,application/zip";
export const TAPIZ_DECK_ACCEPT = ".tapizdeck,application/zip";

interface Options<T> {
  /** Uploads the chosen archive and returns the created document/deck. */
  upload: (file: File) => Promise<T>;
  /** Called with the newly created item, so the caller can open it in the editor. */
  onImported: (created: T) => void;
  onError: () => void;
}

interface UseArchiveImportResult {
  /** Opens the OS file picker. */
  pick: () => void;
  importing: boolean;
  /** Spread onto a hidden `<input type="file">`. */
  inputProps: {
    ref: React.RefObject<HTMLInputElement | null>;
    type: "file";
    className: string;
    onChange: (event: React.ChangeEvent<HTMLInputElement>) => void;
  };
}

/**
 * Drives "import a `.tapizdoc`/`.tapizdeck`" from a button plus a hidden file input.
 *
 * Shared by Docs and Decks because the flow is identical down to the edge cases: the input's value
 * is cleared before anything else so picking the same file twice in a row still fires a change
 * event, and the in-flight flag keeps an impatient double-click from uploading the archive twice
 * (which would create two documents).
 */
export function useArchiveImport<T>({ upload, onImported, onError }: Options<T>): UseArchiveImportResult {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [importing, setImporting] = useState(false);

  const pick = useCallback(() => {
    if (importing) return;
    inputRef.current?.click();
  }, [importing]);

  const onChange = useCallback(async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file || importing) return;

    setImporting(true);
    try {
      onImported(await upload(file));
    } catch {
      onError();
    } finally {
      setImporting(false);
    }
  }, [importing, upload, onImported, onError]);

  return {
    pick,
    importing,
    inputProps: {
      ref: inputRef,
      type: "file",
      className: "hidden",
      onChange: (event) => { void onChange(event); },
    },
  };
}
