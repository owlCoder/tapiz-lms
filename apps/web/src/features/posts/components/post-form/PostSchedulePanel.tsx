interface PostSchedulePanelProps {
  publishAt:           string;
  setPublishAt:        (v: string) => void;
  expiresAt:           string;
  setExpiresAt:        (v: string) => void;
  notifyOnPublish:     boolean;
  setNotifyOnPublish:  (v: boolean) => void;
  publishToAllGroups:  boolean;
  setPublishToAllGroups: (v: boolean) => void;
  onClear:             () => void;
}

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
  const inputStyle: React.CSSProperties = {
    background:   "var(--color-surface-3)",
    border:       "1px solid var(--color-border-lo)",
    color:        "var(--color-txt-1)",
    borderRadius: "6px",
    padding:      "5px 8px",
    fontSize:     "12px",
  };

  return (
    <div
      className="mt-3 space-y-3 rounded-lg p-3 text-sm"
      style={{
        background: "var(--color-surface-2)",
        border:     "1px solid var(--color-border-lo)",
      }}
    >
      <div className="text-xs font-semibold" style={{ color: "var(--color-txt-2)" }}>
        Zakazano objavljivanje
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className="mb-1 block text-xs" style={{ color: "var(--color-txt-3)" }}>
            Objavi u
          </label>
          <input
            type="datetime-local"
            value={publishAt}
            onChange={(e) => setPublishAt(e.target.value)}
            style={inputStyle}
          />
        </div>
        <div>
          <label className="mb-1 block text-xs" style={{ color: "var(--color-txt-3)" }}>
            Istekne u
          </label>
          <input
            type="datetime-local"
            value={expiresAt}
            onChange={(e) => setExpiresAt(e.target.value)}
            style={inputStyle}
          />
        </div>
      </div>

      <div className="space-y-2">
        <label className="flex cursor-pointer items-center gap-2 text-xs" style={{ color: "var(--color-txt-2)" }}>
          <input
            type="checkbox"
            checked={notifyOnPublish}
            onChange={(e) => setNotifyOnPublish(e.target.checked)}
            className="rounded"
          />
          Pošalji notifikaciju pri objavi
        </label>
        <label className="flex cursor-pointer items-center gap-2 text-xs" style={{ color: "var(--color-txt-2)" }}>
          <input
            type="checkbox"
            checked={publishToAllGroups}
            onChange={(e) => setPublishToAllGroups(e.target.checked)}
            className="rounded"
          />
          Objavi svim grupama
        </label>
      </div>

      <button
        type="button"
        onClick={onClear}
        className="text-xs underline"
        style={{ color: "var(--color-txt-3)" }}
      >
        Obriši zakazivanje
      </button>
    </div>
  );
}
