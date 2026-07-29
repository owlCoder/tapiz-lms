/**
 * Derives the coarse, non-identifying description of a sign-in that #159 stores and compares.
 *
 * Pure on purpose: this is the part with all the edge cases (proxy header formats, IPv6, absent
 * headers), and it must be testable without a request.
 */

/**
 * Truncates a client IP to a network prefix.
 *
 * We store a prefix rather than the address for two reasons. It is personal data with no purpose
 * here beyond "same network as last time", and a full address would make the comparison *worse*:
 * mobile networks re-assign addresses constantly, so exact matching would flag ordinary phone use
 * as new every time.
 *
 * IPv4 keeps three octets (/24). IPv6 keeps the first three groups (/48), which is the usual
 * site-level allocation.
 */
export function truncateIp(raw: string | null | undefined): string | null {
  if (!raw) return null;
  // `x-forwarded-for` is a comma-separated chain; the client is the first entry.
  const first = raw.split(",")[0]?.trim();
  if (!first) return null;

  // Strip a port from `1.2.3.4:5678`, and brackets from `[::1]:5678`.
  let addr = first.startsWith("[") ? first.slice(1, first.indexOf("]")) : first;
  if (addr.includes(".") && addr.includes(":")) addr = addr.split(":")[0]!;
  if (!addr) return null;

  if (addr.includes(":")) {
    const groups = addr.split(":").filter(Boolean);
    if (groups.length === 0) return null;
    return `${groups.slice(0, 3).join(":")}::`;
  }

  const octets = addr.split(".");
  if (octets.length !== 4 || octets.some((o) => !/^\d{1,3}$/.test(o))) return null;
  return `${octets.slice(0, 3).join(".")}.0`;
}

const BROWSERS: Array<[RegExp, string]> = [
  // Order matters: Edge and Opera both claim Chrome, and Chrome claims Safari.
  [/\bEdgA?\//, "Edge"],
  [/\bOPR\//, "Opera"],
  [/\bSamsungBrowser\//, "Samsung Internet"],
  [/\bFirefox\//, "Firefox"],
  [/\bChrome\//, "Chrome"],
  [/\bSafari\//, "Safari"],
];

const PLATFORMS: Array<[RegExp, string]> = [
  [/\bAndroid\b/, "Android"],
  [/\b(iPhone|iPad|iPod)\b/, "iOS"],
  [/\bWindows\b/, "Windows"],
  [/\b(Macintosh|Mac OS X)\b/, "macOS"],
  [/\bLinux\b/, "Linux"],
];

function match(pairs: Array<[RegExp, string]>, ua: string): string | null {
  for (const [re, label] of pairs) if (re.test(ua)) return label;
  return null;
}

/**
 * Reduces a user agent to a short "Chrome on Windows" style label.
 *
 * The raw string is never stored. It is long, high-entropy enough to fingerprint a person, and
 * useless for the actual comparison, which only needs to be stable across the same person's normal
 * use. A version number is deliberately excluded: browsers auto-update, and including it would make
 * every account look new every few weeks.
 */
export function describeDevice(userAgent: string | null | undefined): string | null {
  if (!userAgent) return null;
  const ua = userAgent.slice(0, 400);

  // The Android app identifies itself, so prefer that over the WebView's browser string.
  if (/\bTapiz(LMS)?[/ ]/i.test(ua)) return "Tapiz aplikacija";

  const browser = match(BROWSERS, ua);
  const platform = match(PLATFORMS, ua);

  if (browser && platform) return `${browser} na ${platform}`;
  if (browser) return browser;
  if (platform) return platform;
  return null;
}
