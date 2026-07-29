import { useState, useEffect, ReactNode } from "react";
import { jwtDecode } from "jwt-decode";
import { storeRefreshToken } from "@tapizlabs/sdk/auth";
import type { SessionEndReason } from "@tapizlabs/sdk/auth";
import { rememberSessionEnded } from "../features/auth/hooks/useSessionEndedNotice";
import type { AuthUser } from "../models/auth/AuthUser";
import { storedAuthUserSchema } from "../models/auth/authUserSchema";
import type { UserRole } from "../types/UserRole";
import { AuthContext } from "../features/auth/hooks/useAuth";
import { IDLE_LOCK_STORAGE_KEY } from "../features/auth/hooks/useIdleLock";

interface JwtClaims {
  sub: number;
  email: string;
  role: UserRole;
  firstName: string;
  lastName: string;
  exp: number;
  plan?: string;
  universityId?: number | null;
  universityShortName?: string | null;
  universityName?: string | null;
  facultyId?: number | null;
  facultyShortName?: string | null;
  facultyName?: string | null;
  departmentId?: number | null;
  chairId?: number | null;
  planExpiresAt?: string | null;
}

const FACULTY_LOGO_STORAGE_KEY = "facultyLogoUrl";

function toStoredUser(user: AuthUser): Omit<AuthUser, "facultyLogoUrl"> {
  const storedUser = { ...user };
  delete storedUser.facultyLogoUrl;
  return storedUser;
}

function initAuthState(): AuthUser | null {
  try {
    const token = localStorage.getItem("token");
    const stored = localStorage.getItem("user");
    if (token && stored) {
      const decoded = jwtDecode<JwtClaims>(token);
      if (decoded.exp * 1000 > Date.now()) {
        const parsed = storedAuthUserSchema.parse(JSON.parse(stored)) as AuthUser;
        return {
          ...parsed,
          token,
          role: decoded.role,
          sub: decoded.sub,
          plan: (decoded.plan as AuthUser["plan"]) ?? parsed.plan ?? "pro",
          planExpiresAt: decoded.planExpiresAt ?? null,
          universityId: decoded.universityId ?? parsed.universityId ?? null,
          universityShortName: decoded.universityShortName ?? parsed.universityShortName ?? null,
          universityName: decoded.universityName ?? parsed.universityName ?? null,
          facultyId: decoded.facultyId ?? parsed.facultyId ?? null,
          facultyShortName: decoded.facultyShortName ?? parsed.facultyShortName ?? null,
          facultyName: decoded.facultyName ?? parsed.facultyName ?? null,
          departmentId: decoded.departmentId ?? parsed.departmentId ?? null,
          chairId: decoded.chairId ?? parsed.chairId ?? null,
          facultyLogoUrl: localStorage.getItem(FACULTY_LOGO_STORAGE_KEY),
        };
      }
    }
  } catch { void 0; }
  localStorage.removeItem("token");
  localStorage.removeItem("user");
  // Reached when the stored session is missing, expired or unreadable. The refresh token goes
  // with it: it outlives the access token, so keeping it would leave a live credential behind
  // for a session the app has just decided it cannot restore.
  storeRefreshToken(null);
  localStorage.removeItem(FACULTY_LOGO_STORAGE_KEY);
  return null;
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(() => initAuthState());
  // isLoading is always false - init is synchronous via lazy useState above.
  // It exists so consumers (HomeRedirect, ProtectedRoute) can guard
  // against future async init without further changes.
  const isLoading = false;

  const login = (token: string, role: UserRole, firstName: string, lastName: string, facultyLogoUrl?: string | null) => {
    const decoded = jwtDecode<JwtClaims>(token);
    const resolvedLogo = facultyLogoUrl ?? localStorage.getItem(FACULTY_LOGO_STORAGE_KEY);
    const authUser: AuthUser = {
      token,
      role,
      firstName,
      lastName,
      sub: decoded.sub,
      plan: (decoded.plan as AuthUser["plan"]) ?? "pro",
      planExpiresAt: decoded.planExpiresAt ?? null,
      universityId: decoded.universityId ?? null,
      universityShortName: decoded.universityShortName ?? null,
      universityName: decoded.universityName ?? null,
      facultyId: decoded.facultyId ?? null,
      facultyShortName: decoded.facultyShortName ?? null,
      facultyName: decoded.facultyName ?? null,
      departmentId: decoded.departmentId ?? null,
      chairId: decoded.chairId ?? null,
      facultyLogoUrl: resolvedLogo,
    };
    localStorage.setItem("token", token);
    localStorage.setItem("user", JSON.stringify(toStoredUser(authUser)));
    if (resolvedLogo) localStorage.setItem(FACULTY_LOGO_STORAGE_KEY, resolvedLogo);
    else localStorage.removeItem(FACULTY_LOGO_STORAGE_KEY);
    // A stale idle-lock timestamp from a previous session (one that ended without an explicit
    // logout, e.g. token expiry or closing the tab) must not survive into a fresh login - otherwise
    // useIdleLock's initializer reads that old timestamp and locks the app immediately post-login.
    localStorage.removeItem(IDLE_LOCK_STORAGE_KEY);
    setUser(authUser);
  };

  const logout = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    // Explicit sign-out must drop the refresh token too. Leaving it behind would let the next
    // refresh present a credential belonging to a session the user deliberately ended.
    storeRefreshToken(null);
    localStorage.removeItem(FACULTY_LOGO_STORAGE_KEY);
    // Stale idle-lock timestamps must not survive a logout - otherwise the next login's
    // useIdleLock initializer reads a leftover old timestamp and locks the app immediately.
    localStorage.removeItem(IDLE_LOCK_STORAGE_KEY);
    setUser(null);
  };

  useEffect(() => {
    function checkExpiry() {
      const token = localStorage.getItem("token");
      if (!token) return;
      try {
        const { exp } = jwtDecode<{ exp: number }>(token);
        if (exp * 1000 <= Date.now()) logout();
      } catch {
        logout();
      }
    }

    const id = setInterval(checkExpiry, 60_000);
    const syncAuth = () => setUser(initAuthState());
    // The SDK ends the session when a refresh is refused; this records *why* so the login page
    // can explain a security sign-out rather than dropping the user at a bare form.
    const onSessionEnded = (e: Event) => {
      const reason = (e as CustomEvent<{ reason?: SessionEndReason }>).detail?.reason;
      if (reason === "revoked") rememberSessionEnded(reason);
    };
    window.addEventListener("storage", syncAuth);
    window.addEventListener("auth-updated", syncAuth as EventListener);
    window.addEventListener("session-ended", onSessionEnded as EventListener);
    const onVisible = () => { if (document.visibilityState === "visible") checkExpiry(); };
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      clearInterval(id);
      window.removeEventListener("storage", syncAuth);
      window.removeEventListener("auth-updated", syncAuth as EventListener);
      window.removeEventListener("session-ended", onSessionEnded as EventListener);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, []);

  return (
    <AuthContext.Provider value={{ user, login, logout, isAuthenticated: !!user, isLoading }}>
      {children}
    </AuthContext.Provider>
  );
}

