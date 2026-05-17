import Layout from "../../shared/components/layout/UILayout";
import { useAuth } from "../../features/auth/hooks/useAuth";

export default function AdminDashboardPage() {
  const { user } = useAuth();

  return (
    <Layout>
      <div className="space-y-6 p-6">
        <div>
          <h1 className="text-xl font-bold text-txt-1">Super Admin Panel</h1>
          <p className="mt-1 text-sm text-txt-4">
            Dobrodošao, {user?.firstName} {user?.lastName}. Upravljate celim sistemom.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {[
            { label: "Univerziteti", href: "/super-admin/universities", desc: "Upravljanje licencama" },
            { label: "Fakulteti", href: "/super-admin/faculties", desc: "Plan po fakultetu" },
            { label: "Departmani", href: "/super-admin/departments", desc: "Hijerarhija" },
            { label: "Asistenti", href: "/super-admin/assistants", desc: "Plan i institucija" },
            { label: "Studenti", href: "/super-admin/students", desc: "Aktivacija i fakultet" },
            { label: "Menadžeri", href: "/super-admin/managers", desc: "Faculty manageri" },
          ].map((item) => (
            <a
              key={item.href}
              href={item.href}
              className="block rounded border border-border bg-ink-200 p-4 no-underline transition-colors hover:bg-ink-300"
            >
              <div className="text-sm font-semibold text-txt-1">{item.label}</div>
              <div className="mt-0.5 text-xs text-txt-4">{item.desc}</div>
            </a>
          ))}
        </div>
      </div>
    </Layout>
  );
}
