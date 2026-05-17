import Layout from "../../shared/components/layout/UILayout";

export default function AdminAssistantsPage() {
  return (
    <Layout>
      <div className="p-6 space-y-4">
        <h1 className="text-xl font-bold text-txt-1">Asistenti</h1>
        <p className="text-sm text-txt-4">
          Upravljanje asistentima — plan, institucionalna veza i aktivacija.
          Dostupno kroz API: <code className="rounded bg-ink-300 px-1 py-0.5 text-xs">/api/admin/assistants/:id</code>
        </p>
        <div className="rounded border border-border bg-ink-200 p-4 text-sm text-txt-3">
          Ova stranica je u pripremi. Koristite API direktno ili proširite ovu stranicu po potrebi.
        </div>
      </div>
    </Layout>
  );
}
