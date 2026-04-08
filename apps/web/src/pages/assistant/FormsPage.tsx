import { useState, useEffect, useCallback } from "react";
import Layout from "../../components/Layout";
import { FormBuilder } from "../../components/forms/FormBuilder";
import { FormResponsesView } from "../../components/forms/FormResponsesView";
import { formService } from "../../services/formService";
import { Form } from "../../models/forms/Form";
import { useToast } from "../../hooks/useToast";
import { FormList } from "../../components/forms/FormList";

type View = "list" | "builder" | "edit" | "responses";

export default function FormsPage() {
  const [forms, setForms] = useState<Form[]>([]);
  const [loading, setLoading] = useState(true);
  const [view, setView] = useState<View>("list");
  const [selectedForm, setSelectedForm] = useState<Form | null>(null);
  const { showToast } = useToast();

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await formService.list();
      setForms(res.data);
    } catch {
      showToast("Greška pri učitavanju formi", false);
    } finally {
      setLoading(false);
    }
  }, [showToast]);

  useEffect(() => {
    load();
  }, [load]);

  const handleFormSaved = () => {
    setView("list");
    load();
  };

  if (view === "builder") {
    return (
      <Layout>
        <FormBuilder
          onSave={async (data) => {
            await formService.create(data);
            handleFormSaved();
            showToast("Forma kreirana!", true);
          }}
          onCancel={() => setView("list")}
        />
      </Layout>
    );
  }

  if (view === "edit" && selectedForm) {
    return (
      <Layout>
        <FormBuilder
          initialForm={selectedForm}
          onSave={async (data) => {
            await formService.update(selectedForm.id, data);
            handleFormSaved();
            showToast("Forma ažurirana!", true);
          }}
          onCancel={() => {
            setView("list");
            setSelectedForm(null);
          }}
        />
      </Layout>
    );
  }

  if (view === "responses" && selectedForm) {
    return (
      <Layout>
        <FormResponsesView
          form={selectedForm}
          onBack={() => {
            setView("list");
            setSelectedForm(null);
          }}
        />
      </Layout>
    );
  }

  return (
    <Layout>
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
            setForms((prev) =>
              prev.map((f) =>
                f.id === form.id ? { ...f, isActive: !f.isActive } : f
              )
            );
            showToast(form.isActive ? "Forma deaktivirana" : "Forma aktivirana", true);
          } catch {
            showToast("Greška", false);
          }
        }}
        onDeleteForm={async (id) => {
          try {
            await formService.delete(id);
            setForms((prev) => prev.filter((f) => f.id !== id));
            showToast("Forma obrisana", true);
          } catch {
            showToast("Greška pri brisanju", false);
          }
        }}
      />
    </Layout>
  );
}