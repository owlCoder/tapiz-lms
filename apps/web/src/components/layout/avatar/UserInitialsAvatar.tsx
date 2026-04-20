// Circular avatar showing the user's initials using the app's primary colour palette.
export const UserInitialsAvatar = ({
  firstName,
  lastName,
  size = "sm",
}: {
  firstName?: string;
  lastName?: string;
  size?: "sm" | "md" | "lg";
}) => {
  const initials = `${firstName?.charAt(0) || ""}${lastName?.charAt(0) || ""}`.toUpperCase();

  const sizeClasses = {
    sm: "w-7 h-7 text-xs",
    md: "w-10 h-10 text-sm",
    lg: "w-12 h-12 text-base",
  }[size];

  // Pick one of four primary-palette tiers based on the name so the same
  // person always gets the same shade, but we never leave the brand palette.
  const tiers: [string, string][] = [
    ["var(--color-primary-700)", "var(--color-primary-900)"],
    ["var(--color-primary-600)", "var(--color-primary-800)"],
    ["var(--color-primary-500)", "var(--color-primary-700)"],
    ["var(--color-primary-800)", "var(--color-primary-950)"],
  ];

  const nameKey = (firstName ?? "") + (lastName ?? "");
  let hash = 0;
  for (let i = 0; i < nameKey.length; i++) {
    hash = (nameKey.charCodeAt(i) + ((hash << 5) - hash)) | 0;
  }
  const [from, to] = tiers[Math.abs(hash) % tiers.length];

  return (
    <div
      className={`${sizeClasses} rounded-full flex items-center justify-center text-white font-semibold shadow-sm ring-2 ring-white/20 transition-all duration-200 hover:scale-105 hover:shadow-md`}
      style={{ background: `linear-gradient(135deg, ${from}, ${to})` }}
      title={`${firstName || ""} ${lastName || ""}`.trim() || "User"}
    >
      {initials || "?"}
    </div>
  );
};
