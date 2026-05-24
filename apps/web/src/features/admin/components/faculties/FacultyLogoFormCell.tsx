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

  // Helper: Konvertuje File u base64 string
  const fileToBase64 = (file: File): Promise<string> => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result as string);
      reader.onerror = reject;
      reader.readAsDataURL(file);
    });
  };

  // Helper: Opcionalna kompresija slike
  const compressImage = (base64: string, maxWidth = 400, quality = 0.8): Promise<string> => {
    return new Promise((resolve, reject) => {
      const img = new window.Image(); // Koristi window.Image umesto new Image()
      img.onload = () => {
        const canvas = document.createElement("canvas");
        let width = img.width;
        let height = img.height;

        if (width > maxWidth) {
          height = (height * maxWidth) / width;
          width = maxWidth;
        }

        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext("2d");
        ctx?.drawImage(img, 0, 0, width, height);
        
        const compressed = canvas.toDataURL("image/png", quality);
        resolve(compressed);
      };
      img.onerror = reject;
      img.src = base64;
    });
  };

  const uploadMutation = useMutation({
    mutationFn: async (f: File) => {
      let base64 = await fileToBase64(f);
      
      base64 = await compressImage(base64, 400, 0.6);
      
      return adminService.uploadFacultyLogo(facultyId, { logoBase64: base64 });
    },
    onSuccess: () => { 
      qc.invalidateQueries({ queryKey: ["admin", "faculties"] }); 
      onClose(); 
    },
    onError: () => setError("Greška pri upload-u loga."),
  });

  const deleteMutation = useMutation({
    mutationFn: () => adminService.deleteFacultyLogo(facultyId),
    onSuccess: () => { 
      qc.invalidateQueries({ queryKey: ["admin", "faculties"] }); 
      setPreview(null); 
      setFile(null); 
      onClose(); 
    },
    onError: () => setError("Greška pri brisanju loga."),
  });

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    setError(null);
    const f = e.target.files?.[0];
    if (!f) return;
    
    if (!f.type.includes("png") && !f.type.includes("jpeg") && !f.type.includes("jpg")) {
      setError("Dozvoljeni formati: PNG i JPG/JPEG.");
      return;
    }
    if (f.size > 2 * 1024 * 1024) { 
      setError("Maksimalna veličina: 2 MB."); 
      return; 
    }
    
    setFile(f);
    const previewUrl = URL.createObjectURL(f);
    setPreview(previewUrl);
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
                variant="outline-danger" 
                size="xs"
                icon={<Trash />}  // Bez size prop-a ako nije potreban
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
            <Image />  {/* Bez size prop-a */}
            <span>Kliknite za odabir PNG ili JPG loga (maks. 2 MB)</span>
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
            <Button size="xs" variant="secondary" onClick={() => inputRef.current?.click()}>
              Odaberi sliku
            </Button>
          )}
          {preview && file && (
            <>
              <Button
                size="xs" 
                variant="primary"
                loading={uploadMutation.isPending}
                onClick={() => uploadMutation.mutate(file)}
              >
                Sačuvaj logo
              </Button>
              <Button 
                size="xs" 
                variant="secondary" 
                onClick={() => { 
                  setFile(null); 
                  setPreview(currentLogoUrl); 
                  if (inputRef.current) inputRef.current.value = "";
                }}
              >
                Otkaži
              </Button>
            </>
          )}
          {!file && (
            <Button size="xs" variant="ghost" onClick={onClose}>
              Zatvori
            </Button>
          )}
        </div>
      </div>
    </td>
  );
}