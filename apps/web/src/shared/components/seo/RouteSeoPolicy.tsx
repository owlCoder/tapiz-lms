import { useLayoutEffect } from "react";
import { Helmet } from "react-helmet-async";
import { useLocation } from "react-router-dom";

const PUBLIC_PATHS = new Set([
  "/",
  "/integration",
  "/product-tour",
  "/privacy-policy",
  "/terms-of-service",
  "/status",
  "/changelog",
]);

const PAGE_MANAGED_NOINDEX_PATHS = new Set(["/login", "/register", "/oauth/authorize"]);

function isPublicPath(pathname: string): boolean {
  return PUBLIC_PATHS.has(pathname) || pathname === "/news" || pathname.startsWith("/news/");
}

export function RouteSeoPolicy() {
  const { pathname } = useLocation();

  useLayoutEffect(() => {
    document.head.querySelectorAll("[data-static-seo]").forEach((element) => element.remove());
  }, []);

  if (isPublicPath(pathname) || PAGE_MANAGED_NOINDEX_PATHS.has(pathname)) return null;

  return (
    <Helmet>
      <meta name="robots" content="noindex, nofollow" />
    </Helmet>
  );
}
