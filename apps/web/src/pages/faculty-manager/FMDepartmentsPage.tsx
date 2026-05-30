import { useState, useRef, useEffect } from "react";
import { useTranslation } from "react-i18next";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import Layout from "../../shared/components/layout/UILayout";
import { PageHeader } from "../../shared/components/shared/PageHeader";
import { SectionHeader } from "../../features/dashboard/components/SectionHeader";
import { Button } from "../../shared/components/ui/forms/Button";
import { ConfirmDialog } from "../../shared/components/ui/modals/ConfirmDialog";
import { Grid, Plus, Trash, Check, X, UserMinus, Eye } from "../../shared/components/icons";
import { facultyManagerService } from "../../features/facultyManager/services/facultyManagerService";
import { Field } from "../../features/admin/components/Field";
import { InfoBanner } from "../../features/admin/components/InfoBanner";
import { adminInputClass as iS } from "../../features/admin/components/adminFormStyles";

interface Department { id: number; name: string; shortName: string | null; }
interface Chair { id: number; name: string; shortName: string | null; }
interface AssistantRow { id: number; firstName: string; lastName: string; email: string; isActive?: boolean; departmentId?: number | null; chairId?: number | null; }

const EMPTY_FORM = { name: "", shortName: "" };

export default function FMDepartmentsPage() {
  const { t } = useTranslation("admin");
  const { t: tc } = useTranslation("common");
  const qc = useQueryClient();
  const [selectedDept, setSelectedDept] = useState<number | null>(null);
  const [selectedChair, setSelectedChair] = useState<number | null>(null);
  const [showDeptCreate, setShowDeptCreate] = useState(false);
  const [showChairCreate, setShowChairCreate] = useState(false);
  const [deptForm, setDeptForm] = useState(EMPTY_FORM);
  const [chairForm, setChairForm] = useState(EMPTY_FORM);
  const [searchInput, setSearchInput] = useState("");
  const [searchOpen, setSearchOpen] = useState(false);
  const searchRef = useRef<HTMLDivElement>(null);
  const [deleteTarget, setDeleteTarget] = useState<{ type: "dept" | "chair"; id: number; name: string } | null>(null);

  const { data: departments = [], isLoading } = useQuery<Department[]>({
    queryKey: ["fm", "departments"],
    queryFn: () => facultyManagerService.getDepartments().then((r) => r.data),
  });

  const { data: chairs = [] } = useQuery<Chair[]>({
    queryKey: ["fm", "chairs", selectedDept],
    queryFn: () => facultyManagerService.getChairs(selectedDept!).then((r) => r.data),
    enabled: selectedDept != null,
  });

  const selectedDeptObj = departments.find((d) => d.id === selectedDept);
  const selectedChairObj = chairs.find((ch) => ch.id === selectedChair);

  const { data: allAssistants = [] } = useQuery<AssistantRow[]>({
    queryKey: ["fm", "assistants"],
    queryFn: () => facultyManagerService.getAssistants().then((r) => r.data),
  });

  const createDeptMutation = useMutation({
    mutationFn: () => facultyManagerService.createDepartment({ name: deptForm.name, shortName: deptForm.shortName || undefined }),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["fm", "departments"] }); setShowDeptCreate(false); setDeptForm(EMPTY_FORM); },
  });

  const createChairMutation = useMutation({
    mutationFn: () => facultyManagerService.createChair({ departmentId: selectedDept!, name: chairForm.name, shortName: chairForm.shortName || undefined }),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["fm", "chairs", selectedDept] }); setShowChairCreate(false); setChairForm(EMPTY_FORM); },
  });

  const deleteDeptMutation = useMutation({
    mutationFn: (id: number) => facultyManagerService.deleteDepartment(id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["fm", "departments"] });
      if (selectedDept === deleteTarget?.id) setSelectedDept(null);
      setDeleteTarget(null);
    },
  });

  const deleteChairMutation = useMutation({
    mutationFn: (id: number) => facultyManagerService.deleteChair(id),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["fm", "chairs", selectedDept] }); setDeleteTarget(null); },
  });

  const assignMutation = useMutation({
    mutationFn: ({ chairId, assistantId, departmentId }: { chairId: number; assistantId: number; departmentId: number }) =>
      facultyManagerService.assignAssistantToChair(chairId, assistantId, departmentId),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["fm", "assistants"] }); setSearchInput(""); setSearchOpen(false); },
  });

  const unassignMutation = useMutation({
    mutationFn: ({ chairId, assistantId }: { chairId: number; assistantId: number }) =>
      facultyManagerService.unassignAssistantFromChair(chairId, assistantId),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["fm", "assistants"] }); },
  });

  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (searchRef.current && !searchRef.current.contains(e.target as Node)) setSearchOpen(false);
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const handleDelete = () => {
    if (!deleteTarget) return;
    if (deleteTarget.type === "dept") deleteDeptMutation.mutate(deleteTarget.id);
    else deleteChairMutation.mutate(deleteTarget.id);
  };

  return (
    <Layout wide>
      <div className="space-y-5">
        <PageHeader
          icon={<Grid size={18} />}
          title={t("departments.title")}
          subtitle={t("departments.subtitle")}
          action={
            <Button variant="primary" icon={<Plus size={14} />} onClick={() => { setShowDeptCreate((v) => !v); setShowChairCreate(false); }}>
              {showDeptCreate ? t("fm.departments.toggleCloseDept") : t("fm.departments.toggleOpenDept")}
            </Button>
          }
        />

        <InfoBanner text={t("fm.departments.info")} />

        {showDeptCreate && (
          <div className="border-2 border-primary-300/40 bg-ink-200 p-5 space-y-4 animate-fade-in-up">
            <SectionHeader num="+" title={t("departments.newDept").toUpperCase()} />
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <Field label={t("departments.nameLabel")}>
                <input className={iS} value={deptForm.name} onChange={(e) => setDeptForm({ ...deptForm, name: e.target.value })} />
              </Field>
              <Field label={t("departments.shortNameLabel")}>
                <input className={iS} value={deptForm.shortName} onChange={(e) => setDeptForm({ ...deptForm, shortName: e.target.value })} />
              </Field>
            </div>
            <div className="flex gap-2 justify-end">
              <Button variant="secondary" size="xs" icon={<X size={12} />} onClick={() => { setShowDeptCreate(false); setDeptForm(EMPTY_FORM); }}>{t("departments.cancelLabel")}</Button>
              <Button variant="primary" size="xs" icon={<Check size={12} />} onClick={() => createDeptMutation.mutate()} loading={createDeptMutation.isPending}>{t("departments.saveLabel")}</Button>
            </div>
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          {/* Departments */}
          <section>
            <SectionHeader num="01" title={t("departments.sectionDepts")} />
            <div className="border border-border">
              <table className="w-full text-sm table-collapse">
                <thead className="hidden md:table-header-group">
                  <tr className="border-b border-border bg-ink-300">
                    {[t("fm.departments.columns.name"), t("fm.departments.columns.short"), t("fm.departments.columns.actions")].map((h) => (
                      <th key={h} className="px-4 py-2.5 text-left font-mono text-[9px] tracking-[.12em] text-txt-4 font-semibold">{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {isLoading ? (
                    <tr><td colSpan={3} className="px-4 py-6 text-center text-txt-4 text-sm font-mono">{tc("common.loading")}</td></tr>
                  ) : departments.length === 0 ? (
                    <tr><td colSpan={3} className="px-4 py-10 text-center text-txt-4 text-sm font-mono">{t("departments.emptyDepts")}</td></tr>
                  ) : departments.map((d) => (
                    <>
                      {/* Desktop row */}
                      <tr
                        key={`d-${d.id}`}
                        onClick={() => { setSelectedDept(d.id === selectedDept ? null : d.id); setSelectedChair(null); setSearchInput(""); setSearchOpen(false); }}
                        className={`hidden md:table-row border-t border-border cursor-pointer transition-colors ${selectedDept === d.id ? "bg-primary-300/10 border-l-2 border-l-primary-300" : "hover:bg-ink-300/50"}`}
                      >
                        <td className="px-4 py-3 font-semibold text-txt-1 text-[13px]">{d.name}</td>
                        <td className="px-4 py-3 font-mono text-[10px] text-txt-4 uppercase tracking-wide">{d.shortName ?? "—"}</td>
                        <td className="px-4 py-3" onClick={(e) => e.stopPropagation()}>
                          <Button
                            variant="outline-danger" size="xs" icon={<Trash size={12} />}
                            onClick={() => setDeleteTarget({ type: "dept", id: d.id, name: d.name })}>
                            {t("fm.departments.confirm.deleteLabel")}
                          </Button>
                        </td>
                      </tr>
                      {/* Mobile card */}
                      <tr
                        key={`dm-${d.id}`}
                        className={`md:hidden border-t border-border cursor-pointer transition-colors ${selectedDept === d.id ? "bg-primary-300/10 border-l-2 border-l-primary-300" : ""}`}
                        onClick={() => { setSelectedDept(d.id === selectedDept ? null : d.id); setSelectedChair(null); setSearchInput(""); setSearchOpen(false); }}
                      >
                        <td colSpan={3} className="px-4 py-3">
                          <div className="flex items-center justify-between gap-2">
                            <div>
                              <p className="font-semibold text-txt-1 text-[13px]">{d.name}</p>
                              {d.shortName && <p className="font-mono text-[10px] text-txt-4 uppercase tracking-wide">{d.shortName}</p>}
                            </div>
                            <div onClick={(e) => e.stopPropagation()}>
                              <Button
                                variant="outline-danger" size="xs" icon={<Trash size={12} />}
                                onClick={() => setDeleteTarget({ type: "dept", id: d.id, name: d.name })}>
                                {t("fm.departments.confirm.deleteLabel")}
                              </Button>
                            </div>
                          </div>
                        </td>
                      </tr>
                    </>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          {/* Chairs */}
          <section>
            <div className="flex items-center justify-between mb-2">
              <SectionHeader
                num="02"
                title={selectedDeptObj ? `${t("departments.sectionChairs")} · ${selectedDeptObj.shortName ?? selectedDeptObj.name}` : t("departments.sectionChairs")}
              />
              {selectedDept && (
                <Button variant="outline-secondary" size="xs" icon={<Plus size={12} />}
                  onClick={() => { setShowChairCreate((v) => !v); setChairForm(EMPTY_FORM); }}>
                  {showChairCreate ? t("fm.departments.toggleCloseChair") : t("fm.departments.toggleOpenChair")}
                </Button>
              )}
            </div>

            {showChairCreate && selectedDept && (
              <div className="border-2 border-signal-400/40 bg-ink-200 p-4 space-y-3 mb-3 animate-fade-in-up">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <Field label={t("departments.nameLabel")}>
                    <input className={iS} value={chairForm.name} onChange={(e) => setChairForm({ ...chairForm, name: e.target.value })} />
                  </Field>
                  <Field label={t("departments.shortNameLabel")}>
                    <input className={iS} value={chairForm.shortName} onChange={(e) => setChairForm({ ...chairForm, shortName: e.target.value })} />
                  </Field>
                </div>
                <div className="flex gap-2 justify-end">
                  <Button variant="secondary" size="xs" icon={<X size={12} />} onClick={() => { setShowChairCreate(false); setChairForm(EMPTY_FORM); }}>{t("departments.cancelLabel")}</Button>
                  <Button variant="primary" size="xs" icon={<Check size={12} />} onClick={() => createChairMutation.mutate()} loading={createChairMutation.isPending}>{t("departments.saveLabel")}</Button>
                </div>
              </div>
            )}

            <div className="border border-border">
              <table className="w-full text-sm table-collapse">
                <thead className="hidden md:table-header-group">
                  <tr className="border-b border-border bg-ink-300">
                    {[t("fm.departments.columns.name"), t("fm.departments.columns.short"), t("fm.departments.columns.actions")].map((h) => (
                      <th key={h} className="px-4 py-2.5 text-left font-mono text-[9px] tracking-[.12em] text-txt-4 font-semibold">{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {!selectedDept ? (
                    <tr><td colSpan={3} className="px-4 py-8 text-center text-txt-4 text-sm font-mono">{t("departments.emptyChairs")}</td></tr>
                  ) : chairs.length === 0 ? (
                    <tr><td colSpan={3} className="px-4 py-8 text-center text-txt-4 text-sm font-mono">{t("departments.emptyChairsNone")}</td></tr>
                  ) : chairs.map((ch) => (
                    <>
                      {/* Desktop row */}
                      <tr
                        key={`ch-${ch.id}`}
                        onClick={() => { setSelectedChair(ch.id === selectedChair ? null : ch.id); setSearchInput(""); setSearchOpen(false); }}
                        className={`hidden md:table-row border-t border-border cursor-pointer transition-colors ${selectedChair === ch.id ? "bg-signal-400/10 border-l-2 border-l-signal-400" : "hover:bg-ink-300/50"}`}
                      >
                        <td className="px-4 py-3 font-semibold text-txt-1 text-[13px]">{ch.name}</td>
                        <td className="px-4 py-3 font-mono text-[10px] text-txt-4 uppercase tracking-wide">{ch.shortName ?? "—"}</td>
                        <td className="px-4 py-3" onClick={(e) => e.stopPropagation()}>
                          <div className="flex gap-1.5">
                            <Button
                              variant="outline-secondary" size="xs" icon={<Eye size={12} />}
                              onClick={() => { setSelectedChair(ch.id); setSearchInput(""); setSearchOpen(false); }}>
                              {t("fm.departments.chairAssistants.viewAll")}
                            </Button>
                            <Button
                              variant="outline-danger" size="xs" icon={<Trash size={12} />}
                              onClick={() => setDeleteTarget({ type: "chair", id: ch.id, name: ch.name })}>
                              {t("fm.departments.confirm.deleteLabel")}
                            </Button>
                          </div>
                        </td>
                      </tr>
                      {/* Mobile card */}
                      <tr
                        key={`chm-${ch.id}`}
                        onClick={() => { setSelectedChair(ch.id === selectedChair ? null : ch.id); setSearchInput(""); setSearchOpen(false); }}
                        className={`md:hidden border-t border-border cursor-pointer transition-colors ${selectedChair === ch.id ? "bg-signal-400/10 border-l-2 border-l-signal-400" : ""}`}
                      >
                        <td colSpan={3} className="px-4 py-3">
                          <div className="flex items-center justify-between gap-2">
                            <div>
                              <p className="font-semibold text-txt-1 text-[13px]">{ch.name}</p>
                              {ch.shortName && <p className="font-mono text-[10px] text-txt-4 uppercase tracking-wide">{ch.shortName}</p>}
                            </div>
                            <div className="flex gap-1.5" onClick={(e) => e.stopPropagation()}>
                              <Button
                                variant="outline-secondary" size="xs" icon={<Eye size={12} />}
                                onClick={() => { setSelectedChair(ch.id); setSearchInput(""); setSearchOpen(false); }}>
                                {t("fm.departments.chairAssistants.viewAll")}
                              </Button>
                              <Button
                                variant="outline-danger" size="xs" icon={<Trash size={12} />}
                                onClick={() => setDeleteTarget({ type: "chair", id: ch.id, name: ch.name })}>
                                {t("fm.departments.confirm.deleteLabel")}
                              </Button>
                            </div>
                          </div>
                        </td>
                      </tr>
                    </>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        </div>

        {selectedChair && selectedDept && (() => {
          const chairAssistants = allAssistants.filter((a) => a.chairId === selectedChair);
          const unassigned = allAssistants.filter((a) => a.chairId !== selectedChair);
          const searchFiltered = searchInput.trim().length > 0
            ? unassigned.filter((a) =>
                `${a.firstName} ${a.lastName}`.toLowerCase().includes(searchInput.toLowerCase()) ||
                a.email.toLowerCase().includes(searchInput.toLowerCase())
              )
            : [];
          return (
            <section className="animate-fade-in-up">
              <SectionHeader num="03" title={`${t("fm.departments.chairAssistants.title").toUpperCase()} · ${selectedChairObj?.shortName ?? selectedChairObj?.name ?? ""}`} />
              <div className="border border-border p-4 space-y-4 bg-ink-200">
                <div ref={searchRef} className="relative">
                  <input
                    type="text"
                    className={iS}
                    value={searchInput}
                    placeholder={t("fm.departments.chairAssistants.searchPlaceholder")}
                    onChange={(e) => { setSearchInput(e.target.value); setSearchOpen(true); }}
                    onFocus={() => searchInput.trim().length > 0 && setSearchOpen(true)}
                    onKeyDown={(e) => { if (e.key === "Escape") setSearchOpen(false); }}
                    autoComplete="off"
                  />
                  {searchInput && (
                    <button
                      type="button"
                      onMouseDown={(e) => { e.preventDefault(); setSearchInput(""); setSearchOpen(false); }}
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 text-txt-4 hover:text-txt-2 transition-colors"
                    >
                      <X size={14} />
                    </button>
                  )}
                  {searchOpen && searchFiltered.length > 0 && (
                    <ul className="absolute z-50 mt-1 w-full border border-border bg-ink-100 shadow-lg max-h-52 overflow-y-auto">
                      {searchFiltered.map((a) => (
                        <li
                          key={a.id}
                          onMouseDown={(e) => {
                            e.preventDefault();
                            setSearchOpen(false);
                            setSearchInput("");
                            assignMutation.mutate({ chairId: selectedChair, assistantId: a.id, departmentId: selectedDept });
                          }}
                          className="flex items-center gap-3 px-3 py-2.5 hover:bg-ink-300 cursor-pointer border-b border-border last:border-b-0"
                        >
                          <div className="flex items-center justify-center w-7 h-7 shrink-0 bg-primary-300/15 font-mono text-[10px] font-bold text-primary-300">
                            {a.firstName[0]}{a.lastName[0]}
                          </div>
                          <div className="min-w-0">
                            <p className="text-[13px] font-semibold text-txt-1 truncate">{a.firstName} {a.lastName}</p>
                            <p className="font-mono text-[11px] text-txt-4 truncate">{a.email}</p>
                          </div>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>

                {chairAssistants.length === 0 ? (
                  <p className="text-center text-txt-4 text-sm font-mono py-4">{t("fm.departments.chairAssistants.empty")}</p>
                ) : (
                  <div className="space-y-1">
                    {chairAssistants.map((a) => (
                      <div key={a.id} className="flex items-center justify-between gap-2 px-3 py-2.5 border border-border bg-ink-100">
                        <div className="flex items-center gap-2.5 min-w-0">
                          <div className="flex items-center justify-center w-7 h-7 shrink-0 bg-primary-300/15 font-mono text-[10px] font-bold text-primary-300">
                            {a.firstName[0]}{a.lastName[0]}
                          </div>
                          <div className="min-w-0">
                            <p className="font-semibold text-txt-1 text-[13px] truncate">{a.firstName} {a.lastName}</p>
                            <p className="font-mono text-[11px] text-txt-4 truncate">{a.email}</p>
                          </div>
                        </div>
                        <Button
                          variant="outline-danger" size="xs" icon={<UserMinus size={12} />}
                          loading={unassignMutation.isPending}
                          onClick={() => unassignMutation.mutate({ chairId: selectedChair, assistantId: a.id })}
                        >
                          {t("fm.departments.chairAssistants.unassign")}
                        </Button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </section>
          );
        })()}
      </div>

      {deleteTarget && (
        <ConfirmDialog
          title={t("universities.confirm.deleteTitle", { name: deleteTarget.name })}
          description={deleteTarget.type === "dept" ? t("fm.departments.confirm.deleteDesc_dept") : t("fm.departments.confirm.deleteDesc_chair")}
          confirmLabel={t("fm.departments.confirm.deleteLabel")} danger
          icon={<Trash size={16} />}
          loading={deleteDeptMutation.isPending || deleteChairMutation.isPending}
          onConfirm={handleDelete}
          onCancel={() => setDeleteTarget(null)}
        />
      )}
    </Layout>
  );
}

