// Assistant page for creating, sharing, and viewing responses to survey forms.
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { useQueryClient } from "@tanstack/react-query";
import { PlanGate } from "../../../features/plan/PlanGate";
import { useForms } from "../../../features/forms/hooks/useFormQueries";
import { qk } from "../../../shared/queryKeys";
import { useAuth } from "../../../features/auth/hooks/useAuth";
import Layout from "../../../shared/components/layout/UILayout";
import { FormBuilder } from "../../../features/forms/components/FormBuilder";
import { FormResponsesView } from "../../../features/forms/components/FormResponsesView";
import { formService } from "../../../features/forms/services/formService";
import { Form } from "../../../features/forms/models/Form";
import { useToast } from "../../../shared/hooks/useToast";
import { PageHeader } from "../../../shared/components/shared/PageHeader";
import { FormIcon, Plus, X, ArrowLeft, Info } from "../../../shared/components/icons";
import { Button } from "../../../shared/components/ui/forms/Button";
import { FormList } from "../../../features/forms/components/FormList";
import { SkeletonPageHeader } from "../../../shared/components/ui/skeleton/PageSkeletons";

type View = "list" | "edit" | "responses";

export default function FormsPage() {
  const { t } = useTranslation("forms");
  const qc = useQueryClient();
  const { user } = useAuth();
  const { data: forms = [], isLoading: loading } = useForms();
  const [view, setView] = useState<View>("list");
  const [selectedForm, setSelectedForm] = useState<Form | null>(null);
  const [showInlineBuilder, setShowInlineBuilder] = useState(false);
  const { showToast } = useToast();

  const backToList = () => {
    setView("list");
    setSelectedForm(null);
    setShowInlineBuilder(false);
  };

  // Helper to open new form builder (inline)
  const openNewForm = () => {
    setView("list");
    setSelectedForm(null);
    setShowInlineBuilder(true);
  };

  // Helper to close inline builder
  const closeInlineBuilder = () => {
    setShowInlineBuilder(false);
  };

  // Determine header action button
  const getHeaderAction = () => {
    if (view === "responses") return null; // No action needed in responses view (has its own back)
    if (view === "edit") {
      return (
        <Button variant="secondary" icon={<ArrowLeft size={14} />} onClick={backToList}>
          Nazad na forme
        </Button>
      );
    }
    if (showInlineBuilder) {
      return (
        <Button variant="secondary" icon={<X size={14} />} onClick={closeInlineBuilder}>
          Zatvori
        </Button>
      );
    }
    return (
      <Button variant="primary" icon={<Plus size={14} />} onClick={openNewForm}>
        Nova forma
      </Button>
    );
  };

  // Responses view (separate full page)
  if (view === "responses" && selectedForm) {
    return (
      <Layout wide>
        <PlanGate feature="forms">
          <FormResponsesView form={selectedForm} onBack={backToList} />
        </PlanGate>
      </Layout>
    );
  }

  // Main list/edit view
  return (
    <Layout wide>
      <PlanGate feature="forms">
      <div className="space-y-4">
        {loading ? (
          <SkeletonPageHeader />
        ) : (
          <PageHeader
            icon={<FormIcon size={18} className="text-primary-600 mt-1" />}
            title={t("page.title")}
            subtitle={`${forms.length} ${forms.length === 1 ? "forma" : "formi"} · Kreirajte ankete i prikupljajte odgovore`}
            action={getHeaderAction()}
          />
        )}

        {view === "list" && !loading && (
          <div className="flex items-start gap-2 px-3 py-2.5 rounded-xl bg-primary-50 border border-primary-100 text-xs text-primary-700">
            <Info size={14} className="shrink-0 mt-0.5" />
            <p>
              Kreirajte ankete i upitnike koje studenti popunjavaju putem javnog linka. Forma mora biti aktivna da bi
              studenti mogli da je popune — neaktivne forme ne prihvataju nove odgovore.
            </p>
          </div>
        )}

        {/* Edit mode (inline, but hides list and builder) */}
        {view === "edit" && selectedForm && (
          <div className="card border-2 border-primary-200 p-4">
            <FormBuilder
              initialForm={selectedForm}
              onSave={async ({ openAt, closeAt, ...data }) => {
                await formService.update(selectedForm.id, { ...data, openAt: openAt ?? null, closeAt: closeAt ?? null });
                qc.invalidateQueries({ queryKey: qk.forms() });
                backToList();
                showToast(t("page.toastUpdated"), true);
              }}
              onCancel={backToList}
            />
          </div>
        )}

        {/* New form builder (inline, above list) */}
        {showInlineBuilder && (
          <div className="card border-2 border-primary-200 p-4">
            <FormBuilder
              onSave={async (data) => {
                const res = await formService.create(data);
                qc.setQueryData<Form[]>(qk.forms(), (prev) => [{ ...res.data } as unknown as Form, ...(prev ?? [])]);
                qc.invalidateQueries({ queryKey: qk.forms() });
                setShowInlineBuilder(false);
                showToast(t("page.toastCreated"), true);
              }}
              onCancel={() => setShowInlineBuilder(false)}
            />
          </div>
        )}

        {/* List of forms – only visible when not in edit mode */}
        {view === "list" && (
          <FormList
            forms={forms}
            loading={loading}
            currentUserId={user?.sub ?? 0}
            onNewForm={openNewForm}
            onEditForm={async (form) => {
              const res = await formService.get(form.id);
              setSelectedForm(res.data);
              setView("edit");
              setShowInlineBuilder(false);
            }}
            onViewResponses={(form) => {
              setSelectedForm(form);
              setView("responses");
            }}
            onToggleActive={async (form) => {
              try {
                await formService.update(form.id, { isActive: !form.isActive });
                qc.setQueryData<Form[]>(qk.forms(), (prev) =>
                  prev?.map((f) => f.id === form.id ? { ...f, isActive: !f.isActive } : f),
                );
                showToast(t("page.toastToggled", { status: form.isActive ? "deaktivirana" : "aktivirana" }), true);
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
        )}
      </div>
      </PlanGate>
    </Layout>
  );
}