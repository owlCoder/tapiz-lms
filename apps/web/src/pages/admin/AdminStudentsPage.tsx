import Layout from "../../shared/components/layout/UILayout";

export default function AdminStudentsPage() {
  return (
    <Layout>
      <div className="p-6 space-y-4">
        <h1 className="text-xl font-bold text-txt-1">Studenti</h1>
        <p className="text-sm text-txt-4">
          Aktivacija studenata i promena fakulteta (destruktivna akcija).
        </p>
        <div className="rounded border border-border bg-ink-200 p-4 text-sm text-txt-3">
          Ova stranica je u pripremi. Dostupni API endpoints: <code className="text-xs">/api/admin/students/:id/activate</code> i <code className="text-xs">/api/admin/students/:id/faculty</code>.
        </div>
      </div>
    </Layout>
  );
}
