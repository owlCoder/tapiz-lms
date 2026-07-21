// Posle prijave korisnik se po pravilu vodi na roleHome. Izuzetak je OAuth
// consent tok (/oauth/authorize): stranica pre odlaska na login zapamti pun
// authorize URL, a login ga posle uspešne prijave pročita i vrati korisnika.
export const POST_LOGIN_REDIRECT_KEY = "postLoginRedirect";

/** Dozvoljen je isključivo interni OAuth authorize put - ništa drugo. */
const ALLOWED_PREFIX = "/oauth/authorize";

export function consumePostLoginRedirect(): string | null {
  const value = sessionStorage.getItem(POST_LOGIN_REDIRECT_KEY);
  if (value === null) return null;
  sessionStorage.removeItem(POST_LOGIN_REDIRECT_KEY);
  return value.startsWith(ALLOWED_PREFIX) ? value : null;
}
