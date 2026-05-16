import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { MaterialAttachmentList } from "./MaterialAttachmentList";
import { Toast } from "../../../shared/components/ui/feedback/Toast";
import * as Icon from "../../../shared/components/icons";
import { qk } from "../../../shared/queryKeys";
import { materialService } from "../services/materialService";
import { useToast } from "../../../shared/hooks/useToast";
import { SkeletonMaterialList } from "../../../shared/components/ui/skeleton/PageSkeletons";
import type { MaterialSummaryDto } from "../models/MaterialSummaryDto";

function timeAgo(iso: string): string {
  const diff = Date.now() - new Date(iso).getTime();
  const min  = Math.floor(diff / 60000);
  if (min < 1)  return "upravo";
  if (min < 60) return `pre ${min} min`;
  const h = Math.floor(min / 60);
  if (h < 24)   return `pre ${h} h`;
  const d = Math.floor(h / 24);
  if (d < 7)    return `pre ${d} d`;
  return new Date(iso).toLocaleDateString("sr-RS");
}

function MaterialCard({ material }: { material: MaterialSummaryDto }) {
  const { toast, showToast } = useToast();

  const handleDownload = async (attachmentId: number) => {
    try {
      const res = await materialService.getDownloadUrl(attachmentId);
      if (res.data?.url) window.open(res.data.url, "_blank", "noopener");
    } catch {
      showToast("Greška pri preuzimanju fajla", false);
    }
  };

  return (
    <>
    <div style={{ border: "1px solid var(--color-border-hi)", background: "var(--color-ink-200)" }}>
      <div className="flex items-start gap-3 px-4 py-3">
        <div
          className="p-2 shrink-0 mt-0.5"
          style={{ background: "rgba(94,231,255,0.08)", border: "1px solid rgba(94,231,255,0.12)" }}
        >
          <Icon.Layers size={14} style={{ color: "var(--color-primary-300)" }} />
        </div>

        <div className="flex-1 min-w-0 flex flex-col gap-1.5">
          <span className="text-sm font-semibold" style={{ color: "var(--color-txt-1)" }}>
            {material.title}
          </span>

          {material.description && (
            <p className="text-xs" style={{ color: "var(--color-txt-3)" }}>
              {material.description}
            </p>
          )}

          <div className="flex items-center gap-3 text-[11px]" style={{ color: "var(--color-txt-4)" }}>
            <span>{timeAgo(material.createdAt)}</span>
            {material.attachmentCount > 0 && (
              <span className="flex items-center gap-1">
                <Icon.FileText size={10} />
                {material.attachmentCount} {material.attachmentCount === 1 ? "fajl" : "fajlova"}
              </span>
            )}
          </div>

          {material.attachments.length > 0 && (
            <div className="mt-0.5">
              <MaterialAttachmentList attachments={material.attachments} onDownload={handleDownload} />
            </div>
          )}
        </div>
      </div>
    </div>
    {toast && <Toast message={toast.message} ok={toast.ok} durationMs={toast.durationMs} />}
    </>
  );
}

interface FolderSectionProps {
  folder: string;
  materials: MaterialSummaryDto[];
}

function FolderSection({ folder, materials }: FolderSectionProps) {
  const [collapsed, setCollapsed] = useState(false);
  const label = folder || "Ostalo";

  return (
    <div className="flex flex-col gap-1">
      <button
        type="button"
        onClick={() => setCollapsed(p => !p)}
        className="flex items-center gap-2 px-2 py-1.5 w-full text-left"
        style={{ background: "var(--color-ink-300)", border: "1px solid var(--color-border-hi)" }}
      >
        <Icon.Layers size={13} style={{ color: "var(--color-primary-300)" }} />
        <span className="text-xs font-semibold flex-1" style={{ color: "var(--color-txt-2)" }}>
          {label}
        </span>
        <span className="text-[10px]" style={{ color: "var(--color-txt-4)" }}>
          {materials.length} {materials.length === 1 ? "stavka" : "stavki"}
        </span>
        {collapsed
          ? <Icon.ChevronDown size={12} style={{ color: "var(--color-txt-4)" }} />
          : <Icon.ChevronUp size={12} style={{ color: "var(--color-txt-4)" }} />
        }
      </button>

      {!collapsed && (
        <div className="flex flex-col gap-1 pl-3">
          {materials.map(m => <MaterialCard key={m.id} material={m} />)}
        </div>
      )}
    </div>
  );
}

interface StudentMaterialViewProps {
  subjectId: number;
}

export function StudentMaterialView({ subjectId }: StudentMaterialViewProps) {
  const { data: allMaterials = [], isLoading } = useQuery({
    queryKey: qk.materialsGrouped(subjectId),
    queryFn: () => materialService.listBySubjectGrouped(subjectId).then(r => r.data),
    placeholderData: prev => prev,
  });

  const grouped = new Map<string, MaterialSummaryDto[]>();
  for (const m of allMaterials) {
    const key = m.folder ?? "";
    const list = grouped.get(key) ?? [];
    list.push(m);
    grouped.set(key, list);
  }

  const sortedFolders = [...grouped.keys()].sort((a, b) => {
    if (a === "" && b !== "") return 1;
    if (b === "" && a !== "") return -1;
    return a.localeCompare(b, "sr");
  });

  if (isLoading && allMaterials.length === 0) {
    return <SkeletonMaterialList count={4} />;
  }

  if (allMaterials.length === 0) {
    return (
      <div className="py-8 text-center" style={{ border: "1px dashed var(--color-border-hi)" }}>
        <Icon.Layers size={26} style={{ color: "var(--color-txt-4)", margin: "0 auto 8px" }} />
        <p className="text-sm" style={{ color: "var(--color-txt-3)" }}>
          Nema materijala za ovaj predmet.
        </p>
      </div>
    );
  }

  return (
    <div
      className="flex flex-col gap-3"
      style={{ opacity: isLoading ? 0.6 : 1, transition: "opacity 0.15s" }}
    >
      {sortedFolders.map(folder => (
        <FolderSection key={folder} folder={folder} materials={grouped.get(folder)!} />
      ))}
    </div>
  );
}
