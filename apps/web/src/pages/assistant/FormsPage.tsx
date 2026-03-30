import { useState, useEffect, useCallback } from "react";
import Layout from "../../components/Layout";
import { PageHeader } from "../../components/shared/PageHeader";
import { Spinner } from "../../components/ui/Spinner";
import { Button } from "../../components/ui/Button";
import { ConfirmDialog } from "../../components/ui/ConfirmDialog";
import * as Icon from "../../components/icons";
import { FormBuilder } from "../../components/forms/FormBuilder";
import { FormResponsesView } from "../../components/forms/FormResponsesView";
import { useToast } from "../../hooks/useToast";
import { SkeletonCard, SkeletonPageHeader } from "../../components/ui/Skeleton";
import { Form } from "../../models/forms/Form";
import { formService } from "../../services/formService";

type View = "list" | "builder" | "edit" | "responses";

export default function FormsPage() {
  const [forms, setForms] = useState<Form[]>([]);
  const [loading, setLoading] = useState(true);
  const [view, setView] = useState<View>("list");
  const [selectedForm, setSelectedForm] = useState<Form | null>(null);
  const [deletingId, setDeletingId] = useState<number | null>(null);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [deleteFormId, setDeleteFormId] = useState<number | null>(null);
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
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const handleDelete = async (id: number) => {
    setDeletingId(id);
    try {
      await formService.delete(id);
      setForms((f) => f.filter((x) => x.id !== id));
      showToast("Forma obrisana", true);
    } catch {
      showToast("Greška pri brisanju", false);
    } finally {
      setDeletingId(null);
      setDeleteDialogOpen(false);
      setDeleteFormId(null);
    }
  };

  const handleToggleActive = async (form: Form) => {
    try {
      await formService.update(form.id, { isActive: !form.isActive });
      setForms((f) =>
        f.map((x) =>
          x.id === form.id ? { ...x, isActive: !x.isActive } : x,
        ),
      );
      showToast(form.isActive ? "Forma deaktivirana" : "Forma aktivirana", true);
    } catch {
      showToast("Greška", false);
    }
  };

  const copyLink = (token: string) => {
    const url = `${window.location.origin}/forms/${token}`;
    navigator.clipboard.writeText(url).then(() =>
      showToast("Link kopiran u clipboard!", true),
    );
  };

  if (view === "builder") {
    return (
      <Layout>
        <FormBuilder
          onSave={async (data) => {
            await formService.create(data);
            setView("list");
            load();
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
            setView("list");
            load();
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
      <div className="space-y-5">
        {loading ? (
          <>
            <SkeletonPageHeader />
            <div className="space-y-3">
              {[0, 1, 2].map((i) => (
                <SkeletonCard key={i} className="py-6" />
              ))}
            </div>
          </>
        ) : (
          <>
            <PageHeader
              title="Forme"
              subtitle={`${forms.length} ${forms.length === 1 ? "forma" : "formi"
                } · Kreirajte ankete i prikupljajte odgovore`}
              action={
                <Button
                  variant="primary"
                  icon={<Icon.Plus size={14} />}
                  onClick={() => setView("builder")}
                >
                  Nova forma
                </Button>
              }
            />
            {forms.length === 0 ? (
              <div className="card text-center py-16 text-gray-400">
                <div className="mb-3 opacity-30 flex justify-center">
                  <Icon.FormIcon size={44} />
                </div>
                <p className="text-sm font-medium">Nema formi</p>
                <p className="text-xs mt-1 mb-4">
                  Kreirajte prvu formu da biste počeli da prikupljate odgovore.
                </p>
                <Button
                  variant="primary"
                  icon={<Icon.Plus size={14} />}
                  onClick={() => setView("builder")}
                >
                  Kreiranje forme
                </Button>
              </div>
            ) : (
              <div className="space-y-3">
                {forms.map((form) => (
                  <div
                    key={form.id}
                    className="card"
                    style={{ animation: "var(--animate-fade-in-up)" }}
                  >
                    <div className="flex items-start justify-between gap-4">
                      <div className="flex items-start gap-3 min-w-0">
                        <div className="p-2.5 bg-primary-50 rounded-xl shrink-0">
                          <Icon.FormIcon size={18} className="text-primary-700" />
                        </div>
                        <div className="min-w-0">
                          <div className="flex items-center gap-2 flex-wrap">
                            <p className="font-semibold text-gray-900 text-sm">
                              {form.title}
                            </p>
                            <span
                              className={`text-[10px] font-semibold px-2 py-0.5 rounded-full ${form.isActive
                                  ? "bg-emerald-50 text-emerald-600"
                                  : "bg-gray-100 text-gray-400"
                                }`}
                            >
                              {form.isActive ? "Aktivna" : "Neaktivna"}
                            </span>
                          </div>
                          {form.description && (
                            <p className="text-xs text-gray-400 mt-0.5 truncate">
                              {form.description}
                            </p>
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
                      <div className="flex items-center gap-1.5 shrink-0 flex-wrap justify-end">
                        <button
                          onClick={() => copyLink(form.publicToken)}
                          className="flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium text-primary-700 bg-primary-50 hover:bg-primary-100 rounded-lg transition-colors"
                          title="Kopiraj javni link"
                        >
                          <Icon.Copy size={12} /> Link
                        </button>
                        <button
                          onClick={() => {
                            setSelectedForm(form);
                            setView("responses");
                          }}
                          className="flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium text-gray-600 bg-gray-50 hover:bg-gray-100 rounded-lg transition-colors"
                        >
                          <Icon.Table size={12} /> Odgovori
                        </button>
                        <button
                          onClick={async () => {
                            const res = await formService.get(form.id);
                            setSelectedForm(res.data);
                            setView("edit");
                          }}
                          className="flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium text-gray-600 bg-gray-50 hover:bg-gray-100 rounded-lg transition-colors"
                        >
                          <Icon.Edit size={12} /> Uredi
                        </button>
                        <button
                          onClick={() => handleToggleActive(form)}
                          className="flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium text-gray-600 bg-gray-50 hover:bg-gray-100 rounded-lg transition-colors"
                        >
                          {form.isActive ? <Icon.EyeOff size={12} /> : <Icon.Eye size={12} />}
                          {form.isActive ? "Deaktiviraj" : "Aktiviraj"}
                        </button>
                        <button
                          onClick={() => {
                            setDeleteFormId(form.id);
                            setDeleteDialogOpen(true);
                          }}
                          disabled={deletingId === form.id}
                          className="flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium text-red-600 bg-red-50 hover:bg-red-100 rounded-lg transition-colors disabled:opacity-50"
                        >
                          {deletingId === form.id ? (
                            <Spinner size={12} />
                          ) : (
                            <Icon.Trash size={12} />
                          )}
                          Obriši
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </>
        )}
      </div>

      {deleteDialogOpen && <ConfirmDialog
        title="Obriši formu"
        description={
          <>
            Da li ste sigurni da želite da obrišete formu?
            <br />
            Ova akcija je nepovratna.
          </>
        }
        confirmLabel="Obriši"
        cancelLabel="Odustani"
        loading={deletingId !== null}
        onConfirm={() => {
          if (deleteFormId !== null) handleDelete(deleteFormId);
        }}
        onCancel={() => {
          setDeleteDialogOpen(false);
          setDeleteFormId(null);
        }}
        icon={<Icon.Trash size={20} />}
        danger
      />}
    </Layout>
  );
}