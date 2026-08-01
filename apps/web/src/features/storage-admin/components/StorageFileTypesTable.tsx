import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { DataTable, Button, Edit, Trash, type Column } from "@tapizlabs/ui";
import type { StorageFileTypePolicyDto } from "../models/storageAdminModels";
import { PageLoadingState } from "../../../shared/components/ui/skeleton/PageLoadingState";
import { TableEmptyState } from "../../../shared/components/shared/TableEmptyState";

interface Props {
  policies: StorageFileTypePolicyDto[];
  isLoading: boolean;
  onEdit: (policy: StorageFileTypePolicyDto) => void;
  onRemove: (policy: StorageFileTypePolicyDto) => void;
}

export function StorageFileTypesTable({ policies, isLoading, onEdit, onRemove }: Props) {
  const { t } = useTranslation("storageAdmin");

  const columns = useMemo<Column<StorageFileTypePolicyDto>[]>(
    () => [
      {
        id: "scope",
        header: t("fileTypes.columns.scope"),
        className: "font-mono",
        cell: (p) => <span className="text-txt-1">{p.scopePrefix || t("fileTypes.globalLabel")}</span>,
      },
      {
        id: "extensions",
        header: t("fileTypes.columns.extensions"),
        className: "max-w-md",
        cell: (p) => (
          <div className="flex flex-wrap gap-1">
            {p.allowedExt.map((ext) => (
              <span key={ext} className="px-2 py-0.5 rounded text-2xs font-semibold bg-ink-400/60 text-txt-2 border border-border">
                .{ext}
              </span>
            ))}
          </div>
        ),
      },
      {
        id: "setBy",
        header: t("fileTypes.columns.setBy"),
        cell: (p) => <span className="text-txt-4">{p.setBy}</span>,
      },
    ],
    [t],
  );

  if (isLoading) return <PageLoadingState />;

  return (
    <DataTable
      data={policies}
      columns={columns}
      rowKey={(p) => p.scopePrefix || "global"}
      emptyState={<TableEmptyState surface={false} size="compact" glyph="materials" message={t("fileTypes.empty")} />}
      rowActions={(p) => (
        <div className="flex justify-end gap-2">
          <Button variant="secondary" size="sm" icon={<Edit size={13} />} onClick={() => onEdit(p)}>
            {t("shared.edit")}
          </Button>
          {p.scopePrefix !== "" && p.scopePrefix !== "global" && (
            <Button variant="ghost" size="sm" icon={<Trash size={13} />} onClick={() => onRemove(p)}>
              {t("shared.remove")}
            </Button>
          )}
        </div>
      )}
    />
  );
}
