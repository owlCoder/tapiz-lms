export const UserInitialsAvatar = ({ firstName, lastName, size = "sm" }: { firstName?: string; lastName?: string; size?: "sm" | "md" | "lg" }) => {
  const initials = `${firstName?.charAt(0) || ""}${lastName?.charAt(0) || ""}`.toUpperCase();
  const sizeClasses = {
    sm: "w-7 h-7 text-xs",
    md: "w-10 h-10 text-sm",
    lg: "w-12 h-12 text-base",
  }[size];

  // Generate a consistent hue from the name
  const getHueFromName = (name: string) => {
    let hash = 0;
    for (let i = 0; i < name.length; i++) {
      hash = name.charCodeAt(i) + ((hash << 5) - hash);
    }
    return Math.abs(hash % 360);
  };

  const hue = firstName && lastName ? getHueFromName(firstName + lastName) : 210; // default blue
  // Use a gradient with two shades of the same hue
  const gradientStyle = {
    background: `linear-gradient(135deg, hsl(${hue}, 70%, 55%), hsl(${hue}, 70%, 40%))`,
  };

  return (
    <div
      className={`${sizeClasses} rounded-full flex items-center justify-center text-white font-semibold shadow-sm ring-2 ring-white/20 transition-all duration-200 hover:scale-105 hover:shadow-md`}
      style={gradientStyle}
      title={`${firstName || ""} ${lastName || ""}`.trim() || "User"}
    >
      {initials || "?"}
    </div>
  );
};