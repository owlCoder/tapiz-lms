import { useSystemStatusQuery } from "../../features/status/hooks/useSystemStatusQuery";

/**
 * True while the server reports file storage as switched off (FILE_STORAGE_ENABLED) or not set up.
 * An unknown status disables nothing; the API still refuses with FILE_STORAGE_UNAVAILABLE.
 */
export function useFileStorageOff(): boolean {
  const { data } = useSystemStatusQuery({ poll: false });
  return data?.components?.storage?.detailCode === "not_configured";
}
