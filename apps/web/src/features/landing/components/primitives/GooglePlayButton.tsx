const PACKAGE_NAME = "rs.tapizlabs.lms";

function PlayGlyph() {
  return (
    <svg width="16" height="16" viewBox="0 0 512 512" aria-hidden="true">
      <path
        fill="#00D9C0"
        d="M99.617 8.057a24.77 24.77 0 0 0-13.336 4.104L299.9 235.878l68.522-68.522L99.617 8.057Z"
      />
      <path
        fill="#FFD400"
        d="m420.583 225.4-56.756-32.909-71.077 71.078 71.078 71.077 56.905-32.986a24.749 24.749 0 0 0 12.409-21.442c0-8.798-4.6-16.837-12.559-21.818Z"
      />
      <path
        fill="#FF3D00"
        d="M299.9 276.147 86.281 499.868a24.77 24.77 0 0 0 13.336 4.104l269.809-159.32L299.9 276.147Z"
      />
      <path
        fill="#00C853"
        d="M86.281 12.161C80.99 15.667 77.4 21.267 77.4 28.4v455.2c0 7.133 3.59 12.733 8.881 16.239L299.9 276.147 86.281 12.161Z"
      />
    </svg>
  );
}

export function GooglePlayButton({ label }: { label: string }) {
  return (
    <a
      href={`https://play.google.com/store/apps/details?id=${PACKAGE_NAME}`}
      target="_blank"
      rel="noopener noreferrer"
      className="lp-btn lp-btn-secondary inline-flex items-center justify-center gap-2 px-5 py-2.5 text-sm transition-all duration-150 cursor-pointer"
    >
      <PlayGlyph />
      <span>{label}</span>
    </a>
  );
}
