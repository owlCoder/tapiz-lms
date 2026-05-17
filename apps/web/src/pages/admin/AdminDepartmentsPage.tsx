import Layout from "../../shared/components/layout/UILayout";

export default function AdminDepartmentsPage() {
  return (
    <Layout>
      <div className="p-6 space-y-4">
        <h1 className="text-xl font-bold text-txt-1">Departmani i katedre</h1>
        <p className="text-sm text-txt-4">
          Departmane i katedre možete pregledati kroz institucionalnu hijerarhiju (Institucije → Institucija → browse endpoint-i).
          CRUD za ove entitete dostupan je kroz API endpoints.
        </p>
      </div>
    </Layout>
  );
}
