import { useRef, useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { adminService } from "@tapizlabs/sdk/admin";
import { Button, BaseModal, Eye, Check, X } from "@tapizlabs/ui";
import { Trash, Image, FileUpload } from "@tapizlabs/ui";
import { FormError } from "@tapizlabs/ui";
import { FacultyLogoBrandPreview } from "./FacultyLogoBrandPreview";

interface Props {
  facultyId: number;
  currentLogoUrl: string | null;
  onClose: () => void;
}

const MAX_SIZE = 200;

const compressImage = (base64: string, quality = 0.8): Promise<string> =>
  new Promise((resolve, reject) => {
    const img = new window.Image();
    img.onload = () => {
      let { width, height } = img;
      if (width > MAX_SIZE || height > MAX_SIZE) {
        if (width > height) {
          height = Math.round((height * MAX_SIZE) / width);
          width = MAX_SIZE;
        } else {
          width = Math.round((width * MAX_SIZE) / height);
          height = MAX_SIZE;
        }
      }
      const canvas = document.createElement("canvas");
      canvas.width = width;
      canvas.height = height;
      canvas.getContext("2d")?.drawImage(img, 0, 0, width, height);
      resolve(canvas.toDataURL("image/png", quality));
    };
    img.onerror = reject;
    img.src = base64;
  });

export function FacultyLogoFormCell({ facultyId, currentLogoUrl, onClose }: Props) {
  const { t } = useTranslation("admin");
  const qc = useQueryClient();
  const inputRef = useRef<HTMLInputElement>(null);
  const [preview, setPreview] = useState<string | null>(currentLogoUrl);
  const [file, setFile] = useState<File | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [showBrandPreview, setShowBrandPreview] = useState(false);

  const fileToBase64 = (f: File): Promise<string> =>
    new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result as string);
      reader.onerror = reject;
      reader.readAsDataURL(f);
    });

  const uploadMutation = useMutation({
    mutationFn: async (f: File) => {
      const raw = await fileToBase64(f);
      const base64 = await compressImage(raw, 0.8);
      return adminService.uploadFacultyLogo(facultyId, { logoBase64: base64 });
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["admin", "faculties"] });
      onClose();
    },
    onError: () => setError(t("faculties.logo.errorUpload")),
  });

  const deleteMutation = useMutation({
    mutationFn: () => adminService.deleteFacultyLogo(facultyId),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["admin", "faculties"] });
      setPreview(null);
      setFile(null);
      onClose();
    },
    onError: () => setError(t("faculties.logo.errorDelete")),
  });

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    setError(null);
    const f = e.target.files?.[0];
    if (!f) return;
    if (!f.type.includes("png") && !f.type.includes("jpeg") && !f.type.includes("jpg")) {
      setError(t("faculties.logo.errorFormat"));
      return;
    }
    if (f.size > 2 * 1024 * 1024) {
      setError(t("faculties.logo.errorSize"));
      return;
    }
    setFile(f);
    setPreview(URL.createObjectURL(f));
  };

  return (
    <div>
      <div className="flex flex-col gap-3 max-w-sm">
        <p className="text-xs font-semibold text-txt-2">{t("faculties.logo.section")}</p>

        {preview && (
          <div className="flex items-center gap-3">
            <img
              src={preview}
              alt="Logo preview"
              className="faculty-logo"
              style={{ height: 40, width: "auto", maxWidth: 160, objectFit: "contain" }}
            />
            {currentLogoUrl && !file && (
              <Button
                variant="outline-danger"
                size="xs"
                icon={<Trash />}
                loading={deleteMutation.isPending}
                onClick={() => deleteMutation.mutate()}
              >
                {t("faculties.logo.remove")}
              </Button>
            )}
          </div>
        )}

        {!preview && (
          <div
            className="flex items-center gap-2 px-3 py-4 rounded-lg border border-dashed border-border text-txt-4 text-xs cursor-pointer hover:border-primary-300 transition-colors"
            onClick={() => inputRef.current?.click()}
          >
            <Image />
            <span>{t("faculties.logo.hint")}</span>
          </div>
        )}

        <input
          ref={inputRef}
          type="file"
          accept="image/png,image/jpeg,image/jpg"
          className="hidden"
          onChange={handleFileChange}
        />

        <FormError message={error ?? ""} />

        <div className="flex gap-2 flex-wrap">
          {!preview && (
            <Button size="xs" variant="secondary" icon={<FileUpload size={13} />} onClick={() => inputRef.current?.click()}>
              {t("faculties.logo.selectFile")}
            </Button>
          )}
          {preview && file && (
            <>
              <Button
                size="xs"
                variant="primary"
                icon={<Check size={13} />}
                loading={uploadMutation.isPending}
                onClick={() => uploadMutation.mutate(file)}
              >
                {t("faculties.logo.save")}
              </Button>
              <Button size="xs" variant="secondary" icon={<Eye />} onClick={() => setShowBrandPreview(true)}>
                {t("faculties.logo.preview")}
              </Button>
              <Button
                size="xs"
                variant="secondary"
                icon={<X size={13} />}
                onClick={() => {
                  setFile(null);
                  setPreview(currentLogoUrl);
                  if (inputRef.current) inputRef.current.value = "";
                }}
              >
                {t("faculties.logo.cancel")}
              </Button>
            </>
          )}
          {!file && (
            <Button size="xs" variant="ghost" icon={<X size={13} />} onClick={onClose}>
              {t("faculties.logo.toggleClose")}
            </Button>
          )}
        </div>
      </div>

      {preview && file && (
        <BaseModal
          isOpen={showBrandPreview}
          onClose={() => setShowBrandPreview(false)}
          title={t("faculties.logo.previewTitle")}
          size="sm"
        >
          <FacultyLogoBrandPreview logoSrc={preview} />
        </BaseModal>
      )}
    </div>
  );
}

