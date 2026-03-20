import { useState, useCallback } from "react";
import { authService } from "../services/authService";
import { useAuth } from "../contexts/AuthContext";

export function useChangePassword() {
  const { user } = useAuth();
  const [showModal, setShowModal] = useState(false);

  const openModal = useCallback(() => setShowModal(true), []);
  const closeModal = useCallback(() => setShowModal(false), []);

  const handleSubmit = useCallback(
    async (currentPassword: string, newPassword: string) => {
      if (user?.role === "assistant") {
        await authService.changePasswordAssistant(currentPassword, newPassword);
      } else {
        await authService.changePassword(currentPassword, newPassword);
      }
    },
    [user?.role],
  );

  return { showModal, openModal, closeModal, handleSubmit };
}
