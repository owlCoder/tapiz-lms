export function FinderFolderIcon({ open = false }: { open?: boolean }) {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      {open ? (
        <path d="M4 20h13.6a2 2 0 0 0 1.9-1.4L22 11H8.5a2 2 0 0 0-1.9 1.4L4 20V6a2 2 0 0 1 2-2h4l2 2.5h6a2 2 0 0 1 2 2v1.5" />
      ) : (
        <path d="M4 20a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h4l2 2.5h8a2 2 0 0 1 2 2V18a2 2 0 0 1-2 2H4Z" />
      )}
    </svg>
  );
}

export function AddDocumentIcon() {
  return (
    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-9Z" />
      <path d="M14 3v5a1 1 0 0 0 1 1h5" />
      <path d="M12 12v5M9.5 14.5h5" />
    </svg>
  );
}

export function ShareNodesIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <circle cx="5" cy="12" r="2.2" />
      <circle cx="18" cy="5.5" r="2.2" />
      <circle cx="18" cy="18.5" r="2.2" />
      <path d="M7 11 16 6.5M7 13l9 4.5" />
    </svg>
  );
}
