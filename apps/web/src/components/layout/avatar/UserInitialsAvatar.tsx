export const UserInitialsAvatar = ({ firstName, lastName, size = "sm" }: { firstName?: string; lastName?: string; size?: "sm" | "md" }) => {
  const initials = `${firstName?.charAt(0) || ""}${lastName?.charAt(0) || ""}`.toUpperCase();
  const sizeClasses = size === "sm" ? "w-7 h-7 text-xs" : "w-10 h-10 text-sm";
  return (
    <div className={`${sizeClasses} bg-primary-600 rounded-full flex items-center justify-center text-white font-medium`}>
      {initials}
    </div>
  );
};