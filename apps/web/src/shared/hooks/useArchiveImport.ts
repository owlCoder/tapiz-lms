import { useCallback, useRef, useState } from "react";

/** File-picker `accept` for each archive kind. */
export const TAPIZ_DOC_ACCEPT = ".tapizdoc,application/zip";
export const TAPIZ_DECK_ACCEPT = ".tapizdeck,application/zip";

interface Options<T> {
  /** Uploads the chosen archive and returns the created document/deck. */
  upload: (file: File) => Promise<T>;
  /** Called with the newly created item, so the caller can open it in the editor. */
  onImported: (created: T) => void;
  onError: (error: unknown) => void;
}

interface UseArchiveImportResult {
  /** Opens the OS file picker. */
  pick: () => void;
  /** Imports a file supplied by another picker/dropzone without reopening the OS picker. */
  importFile: (file: File) => Promise<void>;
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
 * Drives "import a `.tapizdoc`/`.tapizdeck`" from a button, hidden file input or dropzone.
 *
 * Shared by Docs and Decks because the flow is identical down to the edge cases: the input's value
 * is cleared before anything else so picking the same file twice in a row still fires a change
 * event, and the in-flight ref closes the tiny window before React publishes `importing`, preventing
 * a click and a drop from creating two copies of the same archive.
 */
export function useArchiveImport<T>({ upload, onImported, onError }: Options<T>): UseArchiveImportResult {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const inFlightRef = useRef(false);
  const [importing, setImporting] = useState(false);

  const importFile = useCallback(async (file: File) => {
    if (inFlightRef.current) return;
    inFlightRef.current = true;
    setImporting(true);
    try {
      onImported(await upload(file));
    } catch (error) {
      onError(error);
    } finally {
      inFlightRef.current = false;
      setImporting(false);
    }
  }, [upload, onImported, onError]);

  const pick = useCallback(() => {
    if (inFlightRef.current) return;
    inputRef.current?.click();
  }, []);

  const onChange = useCallback((event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    void importFile(file);
  }, [importFile]);

  return {
    pick,
    importFile,
    importing,
    inputProps: {
      ref: inputRef,
      type: "file",
      className: "hidden",
      onChange,
    },
  };
}
