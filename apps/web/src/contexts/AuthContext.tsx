import { useState, useEffect, ReactNode } from "react";
import { jwtDecode } from "jwt-decode";
import { endSession, getAccessToken, refreshSession, setAccessToken } from "@tapizlabs/sdk/auth";
import type { SessionEndReason } from "@tapizlabs/sdk/auth";
import { rememberSessionEnded } from "../features/auth/hooks/useSessionEndedNotice";
import type { AuthUser } from "../models/auth/AuthUser";
import { storedAuthUserSchema } from "../models/auth/authUserSchema";
import type { UserRole } from "../types/UserRole";
import { AuthContext } from "../features/auth/hooks/useAuth";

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
/** Name and role only. It is what tells a reload that there is a session cookie to use. */
const PROFILE_STORAGE_KEY = "user";

type StoredProfile = Omit<AuthUser, "token" | "facultyLogoUrl">;

function clearStoredSession() {
  localStorage.removeItem(PROFILE_STORAGE_KEY);
  localStorage.removeItem(FACULTY_LOGO_STORAGE_KEY);
  localStorage.removeItem("token");
}

function readProfile(): StoredProfile | null {
  try {
    const stored = localStorage.getItem(PROFILE_STORAGE_KEY);
    if (!stored) return null;
    const profile = storedAuthUserSchema.parse(JSON.parse(stored)) as StoredProfile;
    // Earlier releases kept the access token here and on its own key.
    const clean = JSON.stringify(profile);
    if (clean !== stored) localStorage.setItem(PROFILE_STORAGE_KEY, clean);
    localStorage.removeItem("token");
    return profile;
  } catch {
    clearStoredSession();
    return null;
  }
}

/** The signed-in user. The token is empty until the cookie has been traded for one. */
function currentUser(): AuthUser | null {
  const profile = readProfile();
  if (!profile) return null;
  const token = getAccessToken() ?? "";
  const claims = token ? jwtDecode<JwtClaims>(token) : null;
  return {
    ...profile,
    token,
    role: claims?.role ?? profile.role,
    sub: claims?.sub ?? profile.sub,
    universityId: claims?.universityId ?? profile.universityId ?? null,
    universityShortName: claims?.universityShortName ?? profile.universityShortName ?? null,
    universityName: claims?.universityName ?? profile.universityName ?? null,
    facultyId: claims?.facultyId ?? profile.facultyId ?? null,
    facultyShortName: claims?.facultyShortName ?? profile.facultyShortName ?? null,
    facultyName: claims?.facultyName ?? profile.facultyName ?? null,
    departmentId: claims?.departmentId ?? profile.departmentId ?? null,
    chairId: claims?.chairId ?? profile.chairId ?? null,
    facultyLogoUrl: localStorage.getItem(FACULTY_LOGO_STORAGE_KEY),
  };
}

function belongsTo(token: string, profile: StoredProfile): boolean {
  const claims = jwtDecode<JwtClaims>(token);
  return claims.sub === profile.sub && claims.role === profile.role;
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(() => currentUser());
  // After a reload the access token is gone, so protected pages wait for the cookie to renew it.
  const [isLoading, setIsLoading] = useState(() => user !== null && !user.token);

  useEffect(() => {
    if (!isLoading) return;
    void refreshSession().finally(() => {
      setUser(currentUser());
      setIsLoading(false);
    });
  }, [isLoading]);

  const login = (token: string, role: UserRole, firstName: string, lastName: string, facultyLogoUrl?: string | null) => {
    const claims = jwtDecode<JwtClaims>(token);
    const logo = facultyLogoUrl ?? localStorage.getItem(FACULTY_LOGO_STORAGE_KEY);
    const profile: StoredProfile = {
      role,
      firstName,
      lastName,
      sub: claims.sub,
      universityId: claims.universityId ?? null,
      universityShortName: claims.universityShortName ?? null,
      universityName: claims.universityName ?? null,
      facultyId: claims.facultyId ?? null,
      facultyShortName: claims.facultyShortName ?? null,
      facultyName: claims.facultyName ?? null,
      departmentId: claims.departmentId ?? null,
      chairId: claims.chairId ?? null,
    };
    setAccessToken(token);
    localStorage.setItem(PROFILE_STORAGE_KEY, JSON.stringify(profile));
    if (logo) localStorage.setItem(FACULTY_LOGO_STORAGE_KEY, logo);
    else localStorage.removeItem(FACULTY_LOGO_STORAGE_KEY);
    setIsLoading(false);
    setUser({ ...profile, token, facultyLogoUrl: logo });
  };

  const logout = () => {
    clearStoredSession();
    setUser(null);
    // Revokes the refresh token and clears its cookie on the server.
    return endSession();
  };

  useEffect(() => {
    const syncAuth = () => setUser(currentUser());
    const syncOtherTab = (event: StorageEvent) => {
      if (event.key !== null && event.key !== PROFILE_STORAGE_KEY) return;
      const profile = readProfile();
      const token = getAccessToken();
      // Signed out, or someone else signed in, in another tab: this tab's token is not theirs.
      if (!profile) setAccessToken(null);
      else if (token && !belongsTo(token, profile)) {
        setAccessToken(null);
        void refreshSession().then(syncAuth);
      }
      syncAuth();
    };
    // The SDK ends the session when a refresh is refused; this records *why* so the login page
    // can explain a security sign-out rather than dropping the user at a bare form.
    const onSessionEnded = (e: Event) => {
      const reason = (e as CustomEvent<{ reason?: SessionEndReason }>).detail?.reason;
      if (reason === "revoked") rememberSessionEnded(reason);
    };
    window.addEventListener("storage", syncOtherTab);
    window.addEventListener("auth-updated", syncAuth as EventListener);
    window.addEventListener("session-ended", onSessionEnded as EventListener);
    return () => {
      window.removeEventListener("storage", syncOtherTab);
      window.removeEventListener("auth-updated", syncAuth as EventListener);
      window.removeEventListener("session-ended", onSessionEnded as EventListener);
    };
  }, []);

  return (
    <AuthContext.Provider value={{ user, login, logout, isAuthenticated: !!user, isLoading }}>
      {children}
    </AuthContext.Provider>
  );
}
