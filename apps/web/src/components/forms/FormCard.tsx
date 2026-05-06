// Card displaying a form's title, response count, and action buttons.
import { useState } from "react";
import * as Icon from "../../components/icons";
import { Form } from "../../models/forms/Form";
import { Tooltip } from "../ui/Tooltip";

function formatDt(iso: string): string {
  return new Date(iso).toLocaleString("sr-RS", { dateStyle: "short", timeStyle: "short" });
}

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

  };

  const handleDelete = () => {
    setDeleting(true);
    onDelete();

  };

  return (
    <div className="card" style={{ animation: "var(--animate-fade-in-up)" }}>
      {}
      <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4">
        {}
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
                    ? "bg-primary-50 text-primary-600"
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
              <span className="text-xs text-primary-700 flex items-center gap-1">
                <Icon.Users size={11} />
                {form.responses ?? 0}{" "}
                {(form.responses ?? 0) === 1 ? "odgovor" : "odgovora"}
              </span>
              <span className="text-xs text-gray-400">
                {new Date(form.createdAt).toLocaleDateString("sr-RS")}
              </span>
              {form.openAt && (
                <span className="text-xs text-emerald-600 flex items-center gap-1">
                  <Icon.Calendar size={11} />
                  od {formatDt(form.openAt)}
                </span>
              )}
              {form.closeAt && (
                <span className="text-xs text-amber-600 flex items-center gap-1">
                  <Icon.Calendar size={11} />
                  do {formatDt(form.closeAt)}
                </span>
              )}
            </div>
          </div>
        </div>

        {}
        <div className="flex flex-wrap items-center gap-1.5 sm:justify-end">
          <Tooltip text="Kopiraj javni link za deljenje forme sa studentima">
            <button
              onClick={() => copyLink(form.publicToken)}
              className="flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium text-primary-600 bg-primary-50 hover:bg-zinc-100 rounded-lg transition-colors"
            >
              <Icon.Copy size={12} /> Link
            </button>
          </Tooltip>
          <Tooltip text="Pregledaj sve pristigle odgovore na ovu formu">
            <button
              onClick={onResponses}
              className="flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium text-sky-600 bg-sky-50 hover:bg-sky-200 rounded-lg transition-colors"
            >
              <Icon.Table size={12} /> Odgovori
            </button>
          </Tooltip>
          <Tooltip text="Izmeni pitanja i postavke forme">
            <button
              onClick={onEdit}
              className="flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium text-violet-600 bg-violet-50 hover:bg-violet-100 rounded-lg transition-colors"
            >
              <Icon.Edit size={12} /> Izmena
            </button>
          </Tooltip>
          <Tooltip text={form.isActive ? "Deaktiviraj formu — zatvori primanje novih odgovora" : "Aktiviraj formu — dozvoli slanje odgovora"}>
            <button
              onClick={onToggleActive}
              className="flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium text-amber-600 bg-amber-50 hover:bg-amber-100 rounded-lg transition-colors"
            >
              {form.isActive ? <Icon.EyeOff size={12} /> : <Icon.Eye size={12} />}
              {form.isActive ? "Deaktivacija" : "Aktivacija"}
            </button>
          </Tooltip>
          <Tooltip text="Trajno obriši formu i sve njene odgovore">
            <button
              onClick={handleDelete}
              disabled={deleting}
              className="flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium text-red-600 bg-red-50 hover:bg-red-100 rounded-lg transition-colors"
            >
              {deleting
                ? <span className="w-3 h-3 rounded-full border-2 border-red-600 border-t-transparent animate-spin" />
                : <Icon.Trash size={12} />}
              Brisanje
            </button>
          </Tooltip>
        </div>
      </div>
    </div>
  );
}