import { useRef, useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { adminService } from "@tapizlabs/sdk/admin";
import { BaseModal, Button, Check, FileUpload, FormError, Image, Trash, X } from "@tapizlabs/ui";
import { useTranslation } from "react-i18next";
import { useNamespace } from "../../../../i18n/useNamespace";
import { LOGO_TYPES, MAX_LOGO_BYTES, readLogo } from "./logoFile";
import type { Faculty } from "./facultyTypes";

interface FacultyLogoDialogProps {
  faculty: Faculty;
  onClose: () => void;
}

export function FacultyLogoDialog({ faculty, onClose }: FacultyLogoDialogProps) {
  const { t } = useNamespace("admin");
  const { t: tc } = useTranslation("common");
  const queryClient = useQueryClient();
  const inputRef = useRef<HTMLInputElement>(null);
  const [picked, setPicked] = useState<{ file: File; url: string } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const preview = picked?.url ?? faculty.logoUrl ?? null;

  const done = () => {
    void queryClient.invalidateQueries({ queryKey: ["admin", "faculties"] });
    onClose();
  };
  const upload = useMutation({
    mutationFn: async (file: File) => adminService.uploadFacultyLogo(faculty.id, { logoBase64: await readLogo(file) }),
    onSuccess: done,
    onError: () => setError(t("faculties.logo.errorUpload")),
  });
  const remove = useMutation({
    mutationFn: () => adminService.deleteFacultyLogo(faculty.id),
    onSuccess: done,
    onError: () => setError(t("faculties.logo.errorDelete")),
  });

  const pick = (file: File | undefined) => {
    setError(null);
    if (!file) return;
    if (!LOGO_TYPES.includes(file.type)) return setError(t("faculties.logo.errorFormat"));
    if (file.size > MAX_LOGO_BYTES) return setError(t("faculties.logo.errorSize"));
    setPicked({ file, url: URL.createObjectURL(file) });
  };

  return (
    <BaseModal
      isOpen
      onClose={onClose}
      size="sm"
      icon={<Image size={18} />}
      title={t("faculties.logo.title")}
      subtitle={faculty.name}
      footer={
        <>
          <Button variant="secondary" icon={<X size={14} />} onClick={onClose}>{tc("common.cancel")}</Button>
          <Button icon={<Check size={14} />} disabled={!picked} loading={upload.isPending} onClick={() => picked && upload.mutate(picked.file)}>
            {tc("common.save")}
          </Button>
        </>
      }
    >
      <div className="space-y-3">
        <button
          type="button"
          onClick={() => inputRef.current?.click()}
          className="flex min-h-32 w-full cursor-pointer flex-col items-center justify-center gap-2 rounded-lg border border-dashed border-border p-4 text-xs text-txt-3 transition-colors hover:border-border-hi"
        >
          {preview ? <img src={preview} alt={faculty.name} className="max-h-20 max-w-full object-contain" /> : <FileUpload size={20} />}
          <span>{t("faculties.logo.hint")}</span>
        </button>
        <input ref={inputRef} type="file" accept={LOGO_TYPES.join(",")} className="hidden" onChange={(e) => pick(e.target.files?.[0])} />
        <FormError message={error} />
        {faculty.logoUrl && !picked ? (
          <Button size="sm" variant="outline-danger" icon={<Trash size={14} />} loading={remove.isPending} onClick={() => remove.mutate()}>
            {t("faculties.logo.remove")}
          </Button>
        ) : null}
      </div>
    </BaseModal>
  );
}
