import { useCallback, useEffect, useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, ConfirmDialog, Input, SidePanel } from "@tapizlabs/ui";
import * as Icon from "@tapizlabs/ui";
import type { InlineImageLibraryItemDto } from "@tapizlabs/sdk/contracts";

interface InlineImageLibraryPanelProps {
  isOpen: boolean;
  subjectId: number;
  uploading?: boolean;
  canEdit?: boolean;
  loadItems: (subjectId: number) => Promise<InlineImageLibraryItemDto[]>;
  deleteItem: (subjectId: number, fileId: string) => Promise<void>;
  urlFor: (fileId: string) => string | undefined;
  ensureResolved: (fileIds: string[]) => void;
  onUpload: () => void;
  onInsert: (item: InlineImageLibraryItemDto) => void;
  onClose: () => void;
}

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
 * The API returns metadata only; signed storage URLs stay ephemeral and are resolved through the
 * editor's existing inline-image cache. That keeps durable content limited to `fileId` while still
 * letting the same subject asset be inserted into either editor without re-uploading it.
 */
export function InlineImageLibraryPanel({
  isOpen,
  subjectId,
  uploading = false,
  canEdit = true,
  loadItems,
  deleteItem,
  urlFor,
  ensureResolved,
  onUpload,
  onInsert,
  onClose,
}: InlineImageLibraryPanelProps) {
  const { t } = useTranslation("common");
  const [items, setItems] = useState<InlineImageLibraryItemDto[]>([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(false);
  const [loadFailed, setLoadFailed] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<InlineImageLibraryItemDto | null>(null);
  const [deleting, setDeleting] = useState(false);

  const reload = useCallback(async () => {
    setLoading(true);
    setLoadFailed(false);
    try {
      const next = await loadItems(subjectId);
      setItems(next);
      ensureResolved(next.map((item) => item.fileId));
    } catch {
      setLoadFailed(true);
    } finally {
      setLoading(false);
    }
  }, [ensureResolved, loadItems, subjectId]);

  useEffect(() => {
    if (!isOpen) return;
    setSearch("");
    void reload();
  }, [isOpen, reload]);

  const visibleItems = useMemo(() => {
    const query = search.trim().toLocaleLowerCase();
    if (!query) return items;
    return items.filter((item) => item.name.toLocaleLowerCase().includes(query));
  }, [items, search]);

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await deleteItem(subjectId, deleteTarget.fileId);
      setItems((current) => current.filter((item) => item.fileId !== deleteTarget.fileId));
      setDeleteTarget(null);
    } finally {
      setDeleting(false);
    }
  };

  return (
    <>
      <SidePanel
        isOpen={isOpen}
        onClose={onClose}
        title={t("nav.contentLibrary")}
        icon={<Icon.Image size={18} className="text-primary-300" />}
        closeLabel={t("common.close")}
        width="lg"
        footer={canEdit ? (
          <Button
            type="button"
            variant="primary"
            fullWidth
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

          {loading ? (
            <div className="flex min-h-48 items-center justify-center text-sm text-txt-3">
              {t("common.loading")}
            </div>
          ) : loadFailed ? (
            <div className="flex min-h-48 flex-col items-center justify-center gap-3 text-center">
              <Icon.AlertCircle size={24} className="text-danger-300" />
              <p className="text-sm text-txt-3">{t("common.error")}</p>
              <Button type="button" size="sm" variant="secondary" icon={<Icon.RefreshCw size={13} />} onClick={() => void reload()}>
                {t("common.refresh")}
              </Button>
            </div>
          ) : visibleItems.length === 0 ? (
            <div className="flex min-h-48 flex-col items-center justify-center gap-2 text-center text-txt-3">
              <Icon.Image size={30} />
              <p className="text-sm">{t("common.noData")}</p>
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
              {visibleItems.map((item) => {
                const url = urlFor(item.fileId);
                return (
                  <div
                    key={item.fileId}
                    className="group overflow-hidden rounded-xl border border-border/70 bg-ink-200/55 transition hover:border-primary-400/60 hover:bg-ink-200"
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
                          className="rounded-md p-1.5 text-txt-4 transition hover:bg-danger-500/10 hover:text-danger-300"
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
      </SidePanel>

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
