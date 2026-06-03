interface PostSchedulePanelProps {
  publishAt:             string;
  setPublishAt:          (v: string) => void;
  expiresAt:             string;
  setExpiresAt:          (v: string) => void;
  notifyOnPublish:       boolean;
  setNotifyOnPublish:    (v: boolean) => void;
  publishToAllGroups:    boolean;
  setPublishToAllGroups: (v: boolean) => void;
  onClear:               () => void;
}

const inputCls = "w-full border border-border bg-ink-400 px-2 py-1 text-xs text-txt-1 outline-none focus:border-primary-300";

export function PostSchedulePanel({
  publishAt,
  setPublishAt,
  expiresAt,
  setExpiresAt,
  notifyOnPublish,
  setNotifyOnPublish,
  publishToAllGroups,
  setPublishToAllGroups,
  onClear,
}: PostSchedulePanelProps) {
  return (
    <div className="mt-3 space-y-3 border border-border bg-ink-300 p-3 text-sm">
      <div className="text-xs font-semibold text-txt-2">Zakazano objavljivanje</div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <div>
          <label className="mb-1 block text-xs text-txt-3">Objavi u</label>
          <input
            type="datetime-local"
            value={publishAt}
            onChange={(e) => setPublishAt(e.target.value)}
            className={inputCls}
          />
        </div>
        <div>
          <label className="mb-1 block text-xs text-txt-3">Istekne u</label>
          <input
            type="datetime-local"
            value={expiresAt}
            onChange={(e) => setExpiresAt(e.target.value)}
            className={inputCls}
          />
        </div>
      </div>

      <div className="space-y-2">
        <label className="flex cursor-pointer items-center gap-2 text-xs text-txt-2">
          <input
            type="checkbox"
            checked={notifyOnPublish}
            onChange={(e) => setNotifyOnPublish(e.target.checked)}
          />
          Pošalji notifikaciju pri objavi
        </label>
        <label className="flex cursor-pointer items-center gap-2 text-xs text-txt-2">
          <input
            type="checkbox"
            checked={publishToAllGroups}
            onChange={(e) => setPublishToAllGroups(e.target.checked)}
          />
          Objavi svim grupama
        </label>
      </div>

      <button
        type="button"
        onClick={onClear}
        className="text-xs text-txt-3 underline"
      >
        Obriši zakazivanje
      </button>
    </div>
  );
}
