import { useState } from "react";
import * as Icon from "../../../shared/components/icons";
import { Form } from "../models/Form";
import { Tooltip } from "../../../shared/components/ui/Tooltip";
import { Button } from "../../../shared/components/ui/forms/Button";

function formatDt(iso: string): string {
  return new Date(iso).toLocaleString("sr-RS", { dateStyle: "short", timeStyle: "short" });
}

interface FormCardProps {
  form: Form;
  isOwner: boolean;
  onEdit: () => void;
  onResponses: () => void;
  onToggleActive: () => void;
  onDelete: () => void;
}

export function FormCard({ form, isOwner, onEdit, onResponses, onToggleActive, onDelete }: FormCardProps) {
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
    <div className="card flex flex-col gap-3" style={{ animation: "var(--animate-fade-in-up)" }}>
      {/* Header */}
      <div className="flex items-start gap-3">
        <div
          className="p-2.5 shrink-0"
          style={{ background: "rgba(94,231,255,0.08)", border: "1px solid rgba(94,231,255,0.15)" }}
        >
          <Icon.FormIcon size={18} style={{ color: "var(--color-primary-300)" }} />
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2 flex-wrap">
            <p className="font-semibold text-sm truncate" style={{ color: "var(--color-txt-1)" }}>
              {form.title}
            </p>
            <span
              className="text-[10px] font-semibold px-2 py-0.5 shrink-0"
              style={form.isActive
                ? { background: "rgba(77,214,163,0.1)", color: "var(--color-good)", border: "1px solid rgba(77,214,163,0.25)" }
                : { background: "transparent", color: "var(--color-txt-4)", border: "1px solid var(--color-border-hi)" }
              }
            >
              {form.isActive ? "Aktivna" : "Neaktivna"}
            </span>
          </div>
          {form.description && (
            <p className="text-xs mt-0.5 truncate" style={{ color: "var(--color-txt-4)" }}>
              {form.description}
            </p>
          )}
        </div>
      </div>

      {/* Stats */}
      <div className="flex items-center gap-3 flex-wrap text-xs" style={{ color: "var(--color-txt-3)" }}>
        <span className="flex items-center gap-1" style={{ color: "var(--color-primary-300)" }}>
          <Icon.Users size={11} />
          {form.responses ?? 0}{" "}
          {(form.responses ?? 0) === 1 ? "odgovor" : "odgovora"}
        </span>
        <span>{new Date(form.createdAt).toLocaleDateString("sr-RS")}</span>
        {form.openAt && (
          <span className="flex items-center gap-1" style={{ color: "var(--color-good)" }}>
            <Icon.Calendar size={11} />
            od {formatDt(form.openAt)}
          </span>
        )}
        {form.closeAt && (
          <span className="flex items-center gap-1" style={{ color: "var(--color-warn)" }}>
            <Icon.Calendar size={11} />
            do {formatDt(form.closeAt)}
          </span>
        )}
      </div>

      {/* Actions */}
      <div
        className="flex items-center gap-1.5 flex-wrap pt-3"
        style={{ borderTop: "1px solid var(--color-border)" }}
      >
        <Tooltip text="Kopiraj javni link za deljenje forme sa studentima">
          <Button variant="muted-primary" size="xs" icon={<Icon.Copy size={12} />} onClick={() => copyLink(form.publicToken)}>
            Link
          </Button>
        </Tooltip>
        <Tooltip text="Pregledaj sve pristigle odgovore na ovu formu">
          <Button variant="secondary" size="xs" icon={<Icon.Table size={12} />} onClick={onResponses}>
            Odgovori
          </Button>
        </Tooltip>
        <Tooltip text="Izmeni pitanja i postavke forme">
          <Button variant="secondary" size="xs" icon={<Icon.Edit size={12} />} onClick={onEdit}>
            Izmena
          </Button>
        </Tooltip>
        <Tooltip text={form.isActive ? "Deaktiviraj formu — zatvori primanje novih odgovora" : "Aktiviraj formu — dozvoli slanje odgovora"}>
          <Button
            variant={form.isActive ? "outline-secondary" : "success"}
            size="xs"
            icon={form.isActive ? <Icon.EyeOff size={12} /> : <Icon.Eye size={12} />}
            onClick={onToggleActive}
          >
            {form.isActive ? "Deaktivacija" : "Aktivacija"}
          </Button>
        </Tooltip>
        {isOwner && (
          <Tooltip text="Trajno obriši formu i sve njene odgovore">
            <Button variant="danger" size="xs" icon={<Icon.Trash size={12} />} onClick={handleDelete} loading={deleting}>
              Brisanje
            </Button>
          </Tooltip>
        )}
      </div>
    </div>
  );
}
