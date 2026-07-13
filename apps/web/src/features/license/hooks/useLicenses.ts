import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { licenseService } from "@tapizlabs/sdk/license";
import type { IssueLicensePayload } from "../models/licenseModels";

export function useLicenses() {
  const qc = useQueryClient();
  const query = useQuery({ queryKey: ["admin", "licenses"], queryFn: () => licenseService.list() });
  const invalidate = () => qc.invalidateQueries({ queryKey: ["admin", "licenses"] });
  return {
    ...query,
    issue: useMutation({ mutationFn: (p: IssueLicensePayload) => licenseService.issue(p), onSuccess: invalidate }),
    send: useMutation({ mutationFn: ({ id, to }: { id: number; to?: string | null }) => licenseService.send(id, to), onSuccess: invalidate }),
    revoke: useMutation({ mutationFn: ({ id, reason }: { id: number; reason?: string | null }) => licenseService.revoke(id, reason), onSuccess: invalidate }),
    deactivate: useMutation({ mutationFn: (id: number) => licenseService.deactivate(id), onSuccess: invalidate }),
    reactivate: useMutation({ mutationFn: (id: number) => licenseService.reactivate(id), onSuccess: invalidate }),
    extend: useMutation({ mutationFn: ({ id, addDays }: { id: number; addDays: number }) => licenseService.extend(id, { addDays }), onSuccess: invalidate }),
    upgrade: useMutation({ mutationFn: ({ id, payload }: { id: number; payload: IssueLicensePayload }) => licenseService.upgrade(id, payload), onSuccess: invalidate }),
    remove: useMutation({ mutationFn: (id: number) => licenseService.delete(id), onSuccess: invalidate }),
  };
}

export function useCurrentLicense() {
  return useQuery({ queryKey: ["license", "current"], queryFn: licenseService.current });
}
