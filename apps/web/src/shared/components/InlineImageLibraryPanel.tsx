import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { BaseModal, Button, ConfirmDialog, EmptyState, Input } from "@stative/ui";
import * as Icon from "@stative/ui";
import type { InlineImageLibraryItemDto } from "@stative/sdk/contracts";
import { useFileStorageOff } from "../hooks/useFileStorageOff";
import { FileStorageNotice } from "./shared/FileStorageNotice";

interface InlineImageLibraryPanelProps {
  isOpen: boolean;
  subjectId: number;
  uploading?: boolean;
  canEdit?: boolean;
  loadItems: (subjectId: number) => Promise<InlineImageLibraryItemDto[]>;
  deleteItem: (subjectId: number, fileId: string) => Promise<void>;
  /** Preferred preview resolver: independent from the editor's own image-loading state. */
  resolveUrl?: (fileId: string) => Promise<string>;
  /** Compatibility path for callers already holding the editor image cache. */
  urlFor?: (fileId: string) => string | undefined;
  ensureResolved?: (fileIds: string[]) => void;
  onUpload: () => void;
  onInsert: (item: InlineImageLibraryItemDto) => void;
  onClose: () => void;
}

const PREVIEW_CONCURRENCY = 6;
const EDITOR_CACHE_PREVIEW_LIMIT = 24;

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  const kb = bytes / 1024;
  if (kb < 1024) return `${kb.toFixed(kb >= 100 ? 0 : 1)} KB`;
  const mb = kb / 1024;
  return `${mb.toFixed(mb >= 100 ? 0 : 1)} MB`;
}

/**
 * Canva-style reusable image picker shared by Tapiz Docs and Decks.
 *
 * When a dedicated resolver is supplied, preview URL resolution is local to this panel and capped
 * by a small worker pool. Older callers can still supply the editor cache; that fallback resolves
 * only the first screenful so opening a large library cannot launch hundreds of requests or keep a
 * PDF export blocked while unrelated thumbnails load. Durable content always stores only `fileId`.
 */
export function InlineImageLibraryPanel({
  isOpen,
  subjectId,
  uploading = false,
  canEdit = true,
  loadItems,
  deleteItem,
  resolveUrl,
  urlFor,
  ensureResolved,
  onUpload,
  onInsert,
  onClose,
}: InlineImageLibraryPanelProps) {
  const { t } = useTranslation("common");
  const storageOff = useFileStorageOff();
  const [items, setItems] = useState<InlineImageLibraryItemDto[]>([]);
  const [urls, setUrls] = useState<Record<string, string>>({});
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(false);
  const [loadFailed, setLoadFailed] = useState(false);
  const [actionFailed, setActionFailed] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<InlineImageLibraryItemDto | null>(null);
  const [deleting, setDeleting] = useState(false);
  const previewGeneration = useRef(0);

  const reload = useCallback(async () => {
    setLoading(true);
    setLoadFailed(false);
    setActionFailed(false);
    try {
      const next = await loadItems(subjectId);
      setItems(next);
      setUrls({});
    } catch {
      setLoadFailed(true);
    } finally {
      setLoading(false);
    }
  }, [loadItems, subjectId]);

  /* eslint-disable react-hooks/set-state-in-effect -- opening the remote library starts one bounded load. */
  useEffect(() => {
    if (!isOpen || storageOff) return;
    setSearch("");
    void reload();
  }, [isOpen, reload, storageOff]);
  /* eslint-enable react-hooks/set-state-in-effect */

  useEffect(() => {
    if (!isOpen || items.length === 0) return;

    if (!resolveUrl) {
      ensureResolved?.(items.slice(0, EDITOR_CACHE_PREVIEW_LIMIT).map((item) => item.fileId));
      return;
    }

    const generation = ++previewGeneration.current;
    let nextIndex = 0;

    const worker = async () => {
      while (generation === previewGeneration.current) {
        const item = items[nextIndex++];
        if (!item) return;
        try {
          const url = await resolveUrl(item.fileId);
          if (generation !== previewGeneration.current) return;
          setUrls((current) => current[item.fileId] ? current : { ...current, [item.fileId]: url });
        } catch {
          // A missing/expired asset stays as the normal image placeholder; other previews continue.
        }
      }
    };

    for (let i = 0; i < Math.min(PREVIEW_CONCURRENCY, items.length); i++) void worker();
    return () => { previewGeneration.current += 1; };
  }, [ensureResolved, isOpen, items, resolveUrl]);

  const visibleItems = useMemo(() => {
    const query = search.trim().toLocaleLowerCase();
    if (!query) return items;
    return items.filter((item) => item.name.toLocaleLowerCase().includes(query));
  }, [items, search]);

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    setActionFailed(false);
    try {
      await deleteItem(subjectId, deleteTarget.fileId);
      setItems((current) => current.filter((item) => item.fileId !== deleteTarget.fileId));
      setUrls((current) => {
        const next = { ...current };
        delete next[deleteTarget.fileId];
        return next;
      });
      setDeleteTarget(null);
    } catch {
      setActionFailed(true);
      setDeleteTarget(null);
    } finally {
      setDeleting(false);
    }
  };

  return (
    <>
      <BaseModal
        isOpen={isOpen}
        onClose={onClose}
        title={t("nav.contentLibrary")}
        icon={<Icon.Image size={20} />}
        closeLabel={t("common.close")}
        size="xl"
        xShown
        footer={canEdit && !storageOff ? (
          <Button
            type="button"
            variant="primary"
            icon={<Icon.Upload size={14} />}
            loading={uploading}
            disabled={uploading}
            onClick={onUpload}
          >
            {uploading ? t("common.uploading") : t("common.upload")}
          </Button>
        ) : undefined}
      >
        <div className="space-y-4">
          <Input
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder={t("common.search")}
            aria-label={t("common.search")}
          />

          {actionFailed ? (
            <div className="flex items-center gap-2 rounded-lg border border-warn/25 bg-warn/5 px-3 py-2 text-xs text-warn">
              <Icon.Info size={15} className="shrink-0" />
              <span>{t("common.error")}</span>
            </div>
          ) : null}

          {storageOff ? <FileStorageNotice /> : loading ? (
            <div className="flex min-h-48 items-center justify-center text-sm text-txt-3">
              {t("common.loading")}
            </div>
          ) : loadFailed ? (
            <div className="flex min-h-48 flex-col items-center justify-center gap-3 text-center">
              <Icon.Info size={24} className="text-warn" />
              <p className="text-sm text-txt-3">{t("common.error")}</p>
              <Button type="button" size="sm" variant="secondary" icon={<Icon.RefreshCw size={13} />} onClick={() => void reload()}>
                {t("common.refresh")}
              </Button>
            </div>
          ) : visibleItems.length === 0 ? (
            <EmptyState size="compact" surface={false} icon={<Icon.Image size={20} />} title={t("common.noData")} />
          ) : (
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
              {visibleItems.map((item) => {
                const url = urls[item.fileId] ?? urlFor?.(item.fileId);
                return (
                  <div
                    key={item.fileId}
                    className="group overflow-hidden rounded-xl border border-border/70 bg-ink-200/55 transition hover:border-border-hi hover:bg-ink-200"
                  >
                    <button
                      type="button"
                      className="block w-full text-left disabled:cursor-default"
                      disabled={!canEdit}
                      onClick={() => onInsert(item)}
                      title={canEdit ? t("common.add") : item.name}
                    >
                      <div className="flex aspect-[4/3] items-center justify-center overflow-hidden bg-ink-300/55">
                        {url ? (
                          <img src={url} alt={item.name} loading="lazy" className="h-full w-full object-contain" />
                        ) : (
                          <Icon.Image size={24} className="text-txt-4" />
                        )}
                      </div>
                      <div className="min-w-0 px-2.5 pb-1 pt-2">
                        <p className="truncate text-xs font-medium text-txt-1">{item.name}</p>
                        <p className="mt-0.5 text-2xs text-txt-4">{formatBytes(item.sizeBytes)}</p>
                      </div>
                    </button>
                    {canEdit ? (
                      <div className="flex justify-end px-1.5 pb-1.5">
                        <button
                          type="button"
                          className="rounded-md p-1.5 text-txt-4 transition hover:bg-warn/10 hover:text-warn"
                          title={t("common.delete")}
                          aria-label={`${t("common.delete")}: ${item.name}`}
                          onClick={() => setDeleteTarget(item)}
                        >
                          <Icon.Trash size={13} />
                        </button>
                      </div>
                    ) : null}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </BaseModal>

      {deleteTarget ? (
        <ConfirmDialog
          title={t("common.delete")}
          description={deleteTarget.name}
          confirmLabel={t("common.delete")}
          cancelLabel={t("common.cancel")}
          loading={deleting}
          onConfirm={() => void confirmDelete()}
          onCancel={() => { if (!deleting) setDeleteTarget(null); }}
          icon={<Icon.Trash size={20} />}
          danger
        />
      ) : null}
    </>
  );
}
