import { useCallback, useEffect, useState } from "react";
import { materialService } from "@tapizlabs/sdk/materials";
import { env } from "../../../../lib/env";
import type { AttachmentDownloadState, PublicMaterialDetail, PublicMaterialStatus } from "./types";
import { getApiErrorStatus } from "../../../../shared/hooks/apiErrorDetails";

interface UsePublicMaterialViewManagerParams {
  token: string | undefined;
}

export function usePublicMaterialViewManager({ token }: UsePublicMaterialViewManagerParams) {
  const [material, setMaterial] = useState<PublicMaterialDetail | null>(null);
  const [status, setStatus] = useState<PublicMaterialStatus>("loading");
  const [downloadState, setDownloadState] = useState<Record<number, AttachmentDownloadState>>({});

  const fetchMaterial = useCallback(() => {
    if (!token) return;
    materialService.getPublicMaterial(token)
      .then((r) => { setMaterial(r.data); setStatus("ok"); })
      .catch((err) => {
        setStatus(getApiErrorStatus(err) === 410 ? "expired" : "notfound");
      });
  }, [token]);

  useEffect(() => {
    if (!token) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setStatus("notfound");
      return;
    }
    fetchMaterial();
  }, [token, fetchMaterial]);

  const downloadAttachment = useCallback(async (attachmentId: number, fileName: string) => {
    if (!token) return;
    setDownloadState((prev) => ({ ...prev, [attachmentId]: "downloading" }));

    try {
      const response = await fetch(
        `${env.restApiUrl}/public/materials/${token}/attachments/${attachmentId}/download`,
      );

      if (!response.ok) {
        const body = await response.json().catch(() => null) as { code?: string } | null;
        setDownloadState((prev) => ({
          ...prev,
          [attachmentId]: body?.code === "FILE_NOT_FOUND" ? "missing" : "error",
        }));
        if (body?.code === "FILE_NOT_FOUND") fetchMaterial();
        return;
      }

      const blob = await response.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = fileName;
      a.click();
      URL.revokeObjectURL(url);
      setDownloadState((prev) => ({ ...prev, [attachmentId]: "idle" }));
    } catch {
      setDownloadState((prev) => ({ ...prev, [attachmentId]: "error" }));
    }
  }, [token, fetchMaterial]);

  return { material, status, downloadState, downloadAttachment };
}
