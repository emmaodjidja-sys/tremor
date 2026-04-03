import { useCallback } from "react";
import { useUserStore } from "@/stores/userStore";
import { logAudit } from "@/lib/audit";

export function useAudit() {
  const { user } = useUserStore();

  const log = useCallback(
    (action: string, resourceType: string, resourceId?: string, metadata?: Record<string, unknown>) => {
      if (user) {
        logAudit(user.id, action, resourceType, resourceId, metadata);
      }
    },
    [user]
  );

  return { log };
}
