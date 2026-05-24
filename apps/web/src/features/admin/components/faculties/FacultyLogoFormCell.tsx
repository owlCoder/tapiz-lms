import { useRef, useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { adminService } from "../../services/adminService";
import { Button } from "../../../../shared/components/ui/forms/Button";
import { Trash, Image } from "../../../../shared/components/icons";
import { FormError } from "../../../../shared/components/ui/feedback/FormError";

interface Props {
  facultyId: number;
  currentLogoUrl: string | null;
  onClose: () => void;
}

export function FacultyLogoFormCell({ facultyId, currentLogoUrl, onClose }: Props) {
  const qc = useQueryClient();
  const inputRef = useRef<HTMLInputElement>(null);
  const [preview, setPreview] = useState<string | null>(currentLogoUrl);
  const [file, setFile] = useState<File | null>(null);
  const [error, setError] = useState<string | null>(null);

  const uploadMutation = useMutation({
    mutationFn: (f: File) => {
      const fd = new FormData();
      fd.append("logo", f);
      return adminService.uploadFacultyLogo(facultyId, fd);
    },
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["admin", "faculties"] }); onClose(); },
    onError: () => setError("Greška pri upload-u loga."),
  });

  const deleteMutation = useMutation({
    mutationFn: () => adminService.deleteFacultyLogo(facultyId),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["admin", "faculties"] }); setPreview(null); setFile(null); onClose(); },
    onError: () => setError("Greška pri brisanju loga."),
  });

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setError(null);
    const f = e.target.files?.[0];
    if (!f) return;
    if (f.type !== "image/png") { setError("Dozvoljeni format: PNG."); return; }
    if (f.size > 2 * 1024 * 1024) { setError("Maksimalna veličina: 2 MB."); return; }
    setFile(f);
    setPreview(URL.createObjectURL(f));
  };

  return (
    <td colSpan={5} className="px-4 py-4 bg-ink-200 border-t border-border">
      <div className="flex flex-col gap-3 max-w-sm">
        <p className="text-xs font-semibold text-txt-2">Branding — logo fakulteta</p>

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
                variant="outline-danger" size="xs"
                icon={<Trash size={12} />}
                loading={deleteMutation.isPending}
                onClick={() => deleteMutation.mutate()}
              >
                Ukloni
              </Button>
            )}
          </div>
        )}

        {!preview && (
          <div
            className="flex items-center gap-2 px-3 py-4 border border-dashed border-border text-txt-4 text-xs cursor-pointer hover:border-primary-300 transition-colors"
            onClick={() => inputRef.current?.click()}
          >
            <Image size={16} />
            <span>Kliknite za odabir PNG loga (maks. 2 MB)</span>
          </div>
        )}

        <input
          ref={inputRef}
          type="file"
          accept="image/png"
          className="hidden"
          onChange={handleFileChange}
        />

        <FormError message={error ?? ""} />

        <div className="flex gap-2 flex-wrap">
          {!preview && (
            <Button size="xs" variant="secondary" onClick={() => inputRef.current?.click()}>
              Odaberi PNG
            </Button>
          )}
          {preview && file && (
            <>
              <Button
                size="xs" variant="primary"
                loading={uploadMutation.isPending}
                onClick={() => uploadMutation.mutate(file)}
              >
                Sačuvaj logo
              </Button>
              <Button size="xs" variant="secondary" onClick={() => { setFile(null); setPreview(currentLogoUrl); }}>
                Otkaži
              </Button>
            </>
          )}
          {!file && (
            <Button size="xs" variant="ghost" onClick={onClose}>Zatvori</Button>
          )}
        </div>
      </div>
    </td>
  );
}
