import { useState } from "react";
import type { CourseDesignNodeKey, CourseDesignPlan, CourseDesignWorkspace } from "@tapizlabs/sdk/course-design";
import { BaseModal, Button, Combobox, Link2, Plus, X } from "@tapizlabs/ui";
import { useNamespace } from "../../../i18n/useNamespace";

interface PrerequisiteDialogProps {
  workspace: CourseDesignWorkspace;
  saving: boolean;
  onClose: () => void;
  onSave: (plan: CourseDesignPlan) => void;
}

/** One piece of content that has to be done before another opens. */
export function PrerequisiteDialog({ workspace, saving, onClose, onSave }: PrerequisiteDialogProps) {
  const { t } = useNamespace("courseDesign");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const options = workspace.nodes.map((node) => ({ value: node.key, label: node.title, description: t(`kinds.${node.kind}`) }));
  const ready = Boolean(from && to && from !== to);

  const add = () => {
    if (!ready) return;
    onSave({
      ...workspace.plan,
      prerequisites: [...workspace.plan.prerequisites.filter((edge) => !(edge.from === from && edge.to === to)), { from: from as CourseDesignNodeKey, to: to as CourseDesignNodeKey, minimumScorePercent: null }],
    });
  };

  return (
    <BaseModal
      isOpen
      onClose={onClose}
      size="md"
      icon={<Link2 size={18} />}
      title={t("map.addTitle")}
      footer={(
        <>
          <Button variant="secondary" icon={<X size={15} />} onClick={onClose}>{t("actions.cancel")}</Button>
          <Button variant="primary" icon={<Plus size={15} />} disabled={!ready || saving} onClick={add}>{t("map.add")}</Button>
        </>
      )}
    >
      <div className="space-y-4">
        <p className="text-sm text-txt-3">{t("map.addDescription")}</p>
        <label className="block">
          <span className="label">{t("map.from")}</span>
          <Combobox className="w-full" value={from} onChange={(event) => setFrom(event.target.value)} options={options} placeholder={t("map.chooseContent")} />
        </label>
        <label className="block">
          <span className="label">{t("map.to")}</span>
          <Combobox className="w-full" value={to} onChange={(event) => setTo(event.target.value)} options={options.filter((option) => option.value !== from)} placeholder={t("map.chooseContent")} />
        </label>
      </div>
    </BaseModal>
  );
}
