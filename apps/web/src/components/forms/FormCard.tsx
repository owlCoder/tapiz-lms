import { useState } from "react";
import { Spinner } from "../../components/ui/Spinner";
import * as Icon from "../../components/icons";
import { Form } from "../../models/forms/Form";

interface FormCardProps {
  form: Form;
  onEdit: () => void;
  onResponses: () => void;
  onToggleActive: () => void;
  onDelete: () => void;
}

export function FormCard({ form, onEdit, onResponses, onToggleActive, onDelete }: FormCardProps) {
  const [deleting, setDeleting] = useState(false);

  const copyLink = (token: string) => {
    const url = `${window.location.origin}/forms/${token}`;
    navigator.clipboard.writeText(url);
    // toast handled by parent, but we keep inline for simplicity – you can lift it
  };

  const handleDelete = () => {
    setDeleting(true);
    onDelete();
    // resetting deleting state is handled in parent after async action
  };

  return (
    <div className="card" style={{ animation: "var(--animate-fade-in-up)" }}>
      {/* Responsive layout: column on mobile, row on sm+ */}
      <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4">
        {/* Left side: icon + details */}
        <div className="flex items-start gap-3 min-w-0 flex-1">
          <div className="p-2.5 bg-primary-50 rounded-xl shrink-0">
            <Icon.FormIcon size={18} className="text-primary-700" />
          </div>
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-2 flex-wrap">
              <p className="font-semibold text-gray-900 text-sm">{form.title}</p>
              <span
                className={`text-[10px] font-semibold px-2 py-0.5 rounded-full ${
                  form.isActive
                    ? "bg-emerald-50 text-emerald-600"
                    : "bg-gray-100 text-gray-400"
                }`}
              >
                {form.isActive ? "Aktivna" : "Neaktivna"}
              </span>
            </div>
            {form.description && (
              <p className="text-xs text-gray-400 mt-0.5 truncate">{form.description}</p>
            )}
            <div className="flex items-center gap-3 mt-1.5 flex-wrap">
              <span className="text-xs text-gray-400 flex items-center gap-1">
                <Icon.Users size={11} />
                {form.responses ?? 0}{" "}
                {(form.responses ?? 0) === 1 ? "odgovor" : "odgovora"}
              </span>
              <span className="text-xs text-gray-400">
                {new Date(form.createdAt).toLocaleDateString("sr-RS")}
              </span>
            </div>
          </div>
        </div>

        {/* Right side: action buttons – wraps and uses full width on mobile */}
        <div className="flex flex-wrap items-center gap-1.5 sm:justify-end">
          <button
            onClick={() => copyLink(form.publicToken)}
            className="flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium text-primary-700 bg-primary-50 hover:bg-primary-100 rounded-lg transition-colors"
            title="Kopiraj javni link"
          >
            <Icon.Copy size={12} /> Link
          </button>
          <button
            onClick={onResponses}
            className="flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium text-gray-600 bg-gray-50 hover:bg-gray-100 rounded-lg transition-colors"
          >
            <Icon.Table size={12} /> Odgovori
          </button>
          <button
            onClick={onEdit}
            className="flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium text-gray-600 bg-gray-50 hover:bg-gray-100 rounded-lg transition-colors"
          >
            <Icon.Edit size={12} /> Uredi
          </button>
          <button
            onClick={onToggleActive}
            className="flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium text-gray-600 bg-gray-50 hover:bg-gray-100 rounded-lg transition-colors"
          >
            {form.isActive ? <Icon.EyeOff size={12} /> : <Icon.Eye size={12} />}
            {form.isActive ? "Deaktiviraj" : "Aktiviraj"}
          </button>
          <button
            onClick={handleDelete}
            disabled={deleting}
            className="flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium text-red-600 bg-red-50 hover:bg-red-100 rounded-lg transition-colors disabled:opacity-50"
          >
            {deleting ? <Spinner size={12} /> : <Icon.Trash size={12} />}
            Obriši
          </button>
        </div>
      </div>
    </div>
  );
}