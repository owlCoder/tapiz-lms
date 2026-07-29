import type { ReactNode } from "react";
import { HelmetProvider } from "react-helmet-async";
import { BrowserRouter } from "react-router-dom";
import { QueryClientProvider } from "@tanstack/react-query";
import { Provider as JotaiProvider } from "jotai";
import { AuthProvider } from "../../contexts/AuthContext";
import { ThemeProvider } from "../../contexts/ThemeContext";
import { LanguageProvider } from "../../contexts/LanguageContext";
import { MaintenanceProvider } from "../../contexts/MaintenanceContext";
import { ToastProvider } from "@tapizlabs/ui";
import { UndoProvider } from "../../contexts/UndoContext";
import { queryClient } from "./queryClient";

interface AppProvidersProps {
  children: ReactNode;
}

export function AppProviders({ children }: AppProvidersProps) {
  return (
    <HelmetProvider>
      <JotaiProvider>
        <BrowserRouter>
          <QueryClientProvider client={queryClient}>
            <ThemeProvider>
              <LanguageProvider>
                <AuthProvider>
                  <MaintenanceProvider>
                    <ToastProvider>
                      <UndoProvider>{children}</UndoProvider>
                    </ToastProvider>
                  </MaintenanceProvider>
                </AuthProvider>
              </LanguageProvider>
            </ThemeProvider>
          </QueryClientProvider>
        </BrowserRouter>
      </JotaiProvider>
    </HelmetProvider>
  );
}
