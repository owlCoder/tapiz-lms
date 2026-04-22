// Assistant page for creating, sharing, and viewing responses to survey forms.
import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { useForms, qk } from "../../hooks/useQueries";
import Layout from "../../components/layout/UILayout";
import { FormBuilder } from "../../components/forms/FormBuilder";
import { FormResponsesView } from "../../components/forms/FormResponsesView";
import { formService } from "../../services/formService";
import { Form } from "../../models/forms/Form";
import { useToast } from "../../hooks/useToast";
import { FormList } from "../../components/forms/FormList";

type View = "list" | "builder" | "edit" | "responses";

export default function FormsPage() {
  const qc = useQueryClient();
  const { data: forms = [], isLoading: loading } = useForms();
  const [view, setView]               = useState<View>("list");
  const [selectedForm, setSelectedForm] = useState<Form | null>(null);
  const { showToast } = useToast();

  const backToList = () => { setView("list"); setSelectedForm(null); };

  if (view === "builder") {
    return (
      <Layout wide>
        <FormBuilder
          onSave={async (data) => {
            const res = await formService.create(data);
            qc.setQueryData<Form[]>(qk.forms(), (prev) => [{ ...res.data } as unknown as Form, ...(prev ?? [])]);
            qc.invalidateQueries({ queryKey: qk.forms() });
            backToList();
            showToast("Forma kreirana!", true);
          }}
          onCancel={backToList}
        />
      </Layout>
    );
  }

  if (view === "edit" && selectedForm) {
    return (
      <Layout wide>
        <FormBuilder
          initialForm={selectedForm}
          onSave={async (data) => {
            await formService.update(selectedForm.id, data);
            qc.invalidateQueries({ queryKey: qk.forms() });
            backToList();
            showToast("Forma ažurirana!", true);
          }}
          onCancel={backToList}
        />
      </Layout>
    );
  }

  if (view === "responses" && selectedForm) {
    return (
      <Layout wide>
        <FormResponsesView form={selectedForm} onBack={backToList} />
      </Layout>
    );
  }

  return (
    <Layout wide>
      <FormList
        forms={forms}
        loading={loading}
        onNewForm={() => setView("builder")}
        onEditForm={async (form) => {
          const res = await formService.get(form.id);
          setSelectedForm(res.data);
          setView("edit");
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
            showToast(form.isActive ? "Forma deaktivirana" : "Forma aktivirana", true);
          } catch {
            showToast("Greška", false);
          }
        }}
        onDeleteForm={async (id) => {
          try {
            await formService.delete(id);
            qc.setQueryData<Form[]>(qk.forms(), (prev) => prev?.filter((f) => f.id !== id));
            showToast("Forma obrisana", true);
          } catch {
            showToast("Greška pri brisanju", false);
          }
        }}
      />
    </Layout>
  );
}
