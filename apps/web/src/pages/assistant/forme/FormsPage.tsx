// Assistant page for creating, sharing, and viewing responses to survey forms.
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { useQueryClient } from "@tanstack/react-query";
import { PlanGate } from "../../../features/plan/PlanGate";
import { useForms } from "../../../features/forms";
import { qk } from "../../../shared/queryKeys";
import { useAuth } from "../../../features/auth";
import Layout from "../../../shared/components/layout/UILayout";
import { FormBuilder } from "../../../features/forms";
import { FormResponsesView } from "../../../features/forms";
import { formService } from "../../../features/forms";
import { Form } from "../../../features/forms";
import { useToast } from "../../../shared/hooks/useToast";
import { PageHeader } from "@tapizlabs/ui";
import { FormIcon, Plus } from "@tapizlabs/ui";
import { Button } from "@tapizlabs/ui";
import { FormList } from "../../../features/forms";
import { SkeletonPageHeader } from "@tapizlabs/ui";
import { InfoBanner } from "@tapizlabs/ui";

export default function FormsPage() {
  const { t } = useTranslation("forms");
  const qc = useQueryClient();
  const { user } = useAuth();
  const { data: forms = [], isLoading: loading } = useForms();
  const { showToast } = useToast();

  // Builder panel: either editing an existing form (editForm set) or creating new (creating=true).
  const [editForm, setEditForm] = useState<Form | null>(null);
  const [creating, setCreating] = useState(false);
  // Responses panel.
  const [responsesForm, setResponsesForm] = useState<Form | null>(null);
  const [responsesOpen, setResponsesOpen] = useState(false);

  const builderOpen = creating || editForm !== null;

  const closeBuilder = () => {
    setCreating(false);
    setEditForm(null);
  };

  const openResponses = (form: Form) => {
    setResponsesForm(form);
    setResponsesOpen(true);
  };
  const closeResponses = () => setResponsesOpen(false);

  return (
    <Layout wide>
      <PlanGate feature="forms">
        <div className="space-y-4">
          {loading ? (
            <SkeletonPageHeader />
          ) : (
            <PageHeader
              icon={<FormIcon size={18} className="text-primary-300 mt-1" />}
              title={t("page.title")}
              subtitle={t("page.subtitle", { count: forms.length })}
            />
          )}

          {!loading && <InfoBanner text={t("page.info")} />}

          {!loading && (
            <div className="flex justify-end">
              <Button variant="primary" icon={<Plus size={14} />} onClick={() => { setEditForm(null); setCreating(true); }}>
                {t("page.newForm")}
              </Button>
            </div>
          )}

          <FormList
            forms={forms}
            loading={loading}
            currentUserId={user?.sub ?? 0}
            onNewForm={() => { setEditForm(null); setCreating(true); }}
            onEditForm={async (form) => {
              const res = await formService.get(form.id);
              setCreating(false);
              setEditForm(res.data);
            }}
            onViewResponses={openResponses}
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

          {/* Create / edit form builder — in a SidePanel */}
          {builderOpen && (
            <FormBuilder
              key={editForm?.id ?? "new"}
              isOpen={builderOpen}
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

          {/* Responses — in a SidePanel */}
          {responsesForm && (
            <FormResponsesView
              key={responsesForm.id}
              isOpen={responsesOpen}
              form={responsesForm}
              onBack={closeResponses}
            />
          )}
        </div>
      </PlanGate>
    </Layout>
  );
}
