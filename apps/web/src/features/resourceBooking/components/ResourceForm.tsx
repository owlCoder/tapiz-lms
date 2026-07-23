import { useState } from "react";
import { useTranslation } from "react-i18next";
import type { ResourceDto, ResourceType } from "@tapizlabs/sdk/resource-booking";
import { useCreateResource, useUpdateResource } from "../hooks/useResourceBooking";
import { useApiError } from "../../../shared/hooks/useApiError";
import { Button, FormError, SidePanel } from "@tapizlabs/ui";
import * as Icon from "@tapizlabs/ui";
import { adminInputClass as iS, Field } from "../../admin";

interface ResourceFormProps {
  /** Non-null when editing; null while creating (and while the panel animates closed). */
  resource: ResourceDto | null;
  isOpen: boolean;
  onDone: (ok: boolean) => void;
}

const RESOURCE_TYPES: ResourceType[] = ["room", "equipment", "lab"];

export function ResourceForm({ resource, isOpen, onDone }: ResourceFormProps) {
  const { t } = useTranslation("resourceBooking");
  const { resolveApiError } = useApiError();

  const [name, setName] = useState("");
  const [type, setType] = useState<ResourceType>("room");
  const [capacity, setCapacity] = useState("");
  const [description, setDescription] = useState("");
  const [error, setError] = useState<string | null>(null);

  const isEdit = resource != null;

  // Hydrate/reset the form when the panel opens (it stays mounted for the close animation).
  const [prevOpen, setPrevOpen] = useState(isOpen);
  if (isOpen !== prevOpen) {
    setPrevOpen(isOpen);
    if (isOpen) {
      setName(resource?.name ?? "");
      setType(resource?.type ?? "room");
      setCapacity(resource?.capacity != null ? String(resource.capacity) : "");
      setDescription(resource?.description ?? "");
      setError(null);
    }
  }

  const { mutate: create, isPending: creating } = useCreateResource();
  const { mutate: update, isPending: updating } = useUpdateResource();
  const isPending = creating || updating;

  const handleSubmit = () => {
    setError(null);
    if (!name.trim()) { setError(t("form.nameRequired")); return; }

    const data = {
      name: name.trim(),
      type,
      capacity: capacity ? Number(capacity) : undefined,
      description,
    };

    if (isEdit) {
      update(
        { resourceId: resource.id, data: { ...data, isActive: resource.isActive } },
        { onSuccess: () => onDone(true), onError: (err) => setError(resolveApiError(err, t("form.updateError"))) },
      );
    } else {
      create(data, {
        onSuccess: () => onDone(true),
        onError: (err) => setError(resolveApiError(err, t("form.createError"))),
      });
    }
  };

  return (
    <SidePanel
      isOpen={isOpen}
      onClose={() => onDone(false)}
      title={isEdit ? t("form.editTitle") : t("form.createTitle")}
      subtitle={t("form.subtitle")}
      icon={isEdit ? <Icon.Edit size={18} className="text-primary-300" /> : <Icon.Plus size={18} className="text-primary-300" />}
      closeLabel={t("form.cancel")}
      footer={
        <div className="flex gap-2">
          <Button type="button" fullWidth icon={<Icon.Check size={14} />} loading={isPending} onClick={handleSubmit}>
            {isPending ? t("form.saving") : t("form.save")}
          </Button>
          <Button type="button" variant="secondary" fullWidth icon={<Icon.X size={14} />} onClick={() => onDone(false)}>
            {t("form.cancel")}
          </Button>
        </div>
      }
    >
      <form onSubmit={(e) => { e.preventDefault(); handleSubmit(); }} className="space-y-4">
        <Field label={t("form.nameLabel")}>
          <input type="text" value={name} onChange={(e) => setName(e.target.value)} className={iS} maxLength={200} required />
        </Field>

        <Field label={t("form.typeLabel")}>
          <select value={type} onChange={(e) => setType(e.target.value as ResourceType)} className={iS}>
            {RESOURCE_TYPES.map((rt) => (
              <option key={rt} value={rt}>{t(`type.${rt}`)}</option>
            ))}
          </select>
        </Field>

        <Field label={t("form.capacityLabel")}>
          <input type="number" value={capacity} onChange={(e) => setCapacity(e.target.value)} min={0} max={100000} className={iS} placeholder={t("form.capacityPlaceholder")} />
        </Field>

        <Field label={t("form.descriptionLabel")}>
          <textarea value={description} onChange={(e) => setDescription(e.target.value)} rows={3} className={iS} maxLength={1000} />
        </Field>

        <FormError message={error} />
      </form>
    </SidePanel>
  );
}
