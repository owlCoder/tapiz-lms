// Assistant page for creating, sharing, and viewing responses to survey forms.
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { useQueryClient } from "@tanstack/react-query";
import { useForms } from "../../../features/forms";
import { qk } from "../../../shared/queryKeys";
import { useAuth } from "../../../features/auth";
import { FormBuilder } from "../../../features/forms";
import { formService } from "../../../features/forms";
import { Form } from "../../../features/forms";
import { useToast } from "../../../shared/hooks/useToast";
import { ScreenTitle } from "../../../shared/components/ui/ScreenTitle";
import { Button, Plus } from "@tapizlabs/ui";
import { FormWorkspace } from "../../../features/forms";

export default function FormsPage() {
  const { t } = useTranslation("forms");
  const qc = useQueryClient();
  const { user } = useAuth();
  const { data: forms = [], isLoading: loading } = useForms();
  const { showToast } = useToast();

  // Builder panel: either editing an existing form (editForm set) or creating new (creating=true).
  const [editForm, setEditForm] = useState<Form | null>(null);
  const [creating, setCreating] = useState(false);

  const builderOpen = creating || editForm !== null;

  const closeBuilder = () => {
    setCreating(false);
    setEditForm(null);
  };

  return (
      <>
        <div className="space-y-4">
          <ScreenTitle title={t("page.title")} subtitle={loading ? undefined : t("page.subtitle", { count: forms.length })}>
            <Button variant="primary" icon={<Plus size={14} />} onClick={() => { setEditForm(null); setCreating(true); }}>
              {t("page.newForm")}
            </Button>
          </ScreenTitle>

          <FormWorkspace
            forms={forms}
            loading={loading}
            currentUserId={user?.sub ?? 0}
            onNewForm={() => { setEditForm(null); setCreating(true); }}
            onEditForm={async (form) => {
              const res = await formService.get(form.id);
              setCreating(false);
              setEditForm(res.data);
            }}
            onToggleActive={async (form) => {
              try {
                await formService.update(form.id, { isActive: !form.isActive });
                qc.setQueryData<Form[]>(qk.forms(), (prev) =>
                  prev?.map((f) => f.id === form.id ? { ...f, isActive: !f.isActive } : f),
                );
                showToast(t(form.isActive ? "page.toastDeactivated" : "page.toastActivated"), true);
              } catch {
                showToast(t("page.toastToggleError"), false);
              }
            }}
            onDeleteForm={async (id) => {
              try {
                await formService.delete(id);
                qc.setQueryData<Form[]>(qk.forms(), (prev) => prev?.filter((f) => f.id !== id));
                showToast(t("page.toastDeleted"), true);
              } catch {
                showToast(t("page.toastDeleteError"), false);
              }
            }}
          />

          {/* Create / edit form builder */}
          {builderOpen && (
            <FormBuilder
              key={editForm?.id ?? "new"}
              initialForm={editForm ?? undefined}
              onSave={async ({ openAt, closeAt, ...data }) => {
                if (editForm) {
                  await formService.update(editForm.id, { ...data, openAt: openAt ?? null, closeAt: closeAt ?? null });
                  qc.invalidateQueries({ queryKey: qk.forms() });
                  closeBuilder();
                  showToast(t("page.toastUpdated"), true);
                } else {
                  const res = await formService.create({ ...data, openAt: openAt ?? null, closeAt: closeAt ?? null });
                  qc.setQueryData<Form[]>(qk.forms(), (prev) => [{ ...res.data } as unknown as Form, ...(prev ?? [])]);
                  qc.invalidateQueries({ queryKey: qk.forms() });
                  closeBuilder();
                  showToast(t("page.toastCreated"), true);
                }
              }}
              onCancel={closeBuilder}
            />
          )}
        </div>
      </>
  );
}
