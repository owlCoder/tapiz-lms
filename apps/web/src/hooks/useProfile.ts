import { useState, useEffect } from "react";
import apiClient from "../services/apiClient";
import { AssistantProfile } from "../types/SettingsDialog";

export function useProfile(isAssistant: boolean) {
  const [profile, setProfile] = useState<AssistantProfile | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const endpoint = isAssistant ? "/auth/assistant-profile" : "/auth/student-profile";
    apiClient.get<AssistantProfile>(endpoint)
      .then(r => setProfile(r.data))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [isAssistant]);

  return { profile, loading };
}