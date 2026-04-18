// Shared date formatting utility.
export const formatDate = (iso: string | null): string => {
  if (!iso) return "Nikada";
  return new Date(iso).toLocaleString("sr-RS", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
};
