const PACKAGE_NAME = "rs.tapizlabs.lms";

export function GooglePlayButton({ label }: { label: string }) {
  return (
    <a
      href={`https://play.google.com/store/apps/details?id=${PACKAGE_NAME}`}
      target="_blank"
      rel="noopener noreferrer"
      aria-label={label}
      className="lp-playstore-button"
    >
      <img
        src="https://play.google.com/intl/en_us/badges/static/images/badges/en_badge_web_generic.png"
        alt="Get it on Google Play"
        width="239"
        height="71"
      />
    </a>
  );
}
