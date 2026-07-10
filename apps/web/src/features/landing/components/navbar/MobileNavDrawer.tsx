import { Fragment, useEffect, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { Link } from "react-router-dom";
import { ArrowRight, ChevronDown, Menu, X } from "@tapizlabs/ui";
import { useNamespace } from "../../../../i18n/useNamespace";
import { useEcosystemProducts } from "../../hooks/useEcosystemProducts";
import { LandingButton } from "../primitives/LandingButton";
import { LogoMarkTile } from "../primitives/LogoMarkTile";
import { useAuthTarget } from "../../hooks/useAuthTarget";
import { useAuth } from "../../../auth";

type FlatItem = { label: string; href: string };

// Shared with effects.css: slide/fade duration for the drawer enter/exit.
const TRANSITION_MS = 260;

/** Height-animated disclosure body (grid-rows 0fr→1fr, animates both ways). */
function DrawerGroup({
  label,
  open,
  onToggle,
  children,
}: {
  label: string;
  open: boolean;
  onToggle: () => void;
  children: ReactNode;
}) {
  return (
    <div className="lp-mobile-drawer-group">
      <button type="button" onClick={onToggle} aria-expanded={open} className="lp-mobile-drawer-group-toggle">
        <span>{label}</span>
        <ChevronDown size={14} className={open ? "is-open" : ""} />
      </button>
      <div className={`lp-mobile-drawer-collapse${open ? " is-open" : ""}`}>
        <div className="lp-mobile-drawer-collapse-inner">
          {children}
        </div>
      </div>
    </div>
  );
}

export function MobileNavDrawer({ items }: { items: FlatItem[] }) {
  const { t } = useNamespace("landing");
  const { isAuthenticated } = useAuth();
  const authTarget = useAuthTarget();
  const products = useEcosystemProducts();
  const [open, setOpen] = useState(false);
  const [mounted, setMounted] = useState(false);
  const [shown, setShown] = useState(false);
  const [productsOpen, setProductsOpen] = useState(false);
  const [solutionsOpen, setSolutionsOpen] = useState(false);

  const close = () => setOpen(false);

  // Enter/exit choreography (same pattern as @tapizlabs/ui SidePanel): sync
  // mount/hide during render, then the effect only schedules the slide-in
  // frame or the delayed unmount.
  if (open && !mounted) setMounted(true);
  if (!open && shown) setShown(false);

  useEffect(() => {
    if (open) {
      const raf = requestAnimationFrame(() => requestAnimationFrame(() => setShown(true)));
      return () => cancelAnimationFrame(raf);
    }
    const timer = setTimeout(() => {
      setMounted(false);
      setProductsOpen(false);
      setSolutionsOpen(false);
    }, TRANSITION_MS);
    return () => clearTimeout(timer);
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") close(); };
    document.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = previous;
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  const solutions = [
    { label: t("megaMenu.solutions.oneAccount.title"), href: "#features" },
    { label: t("megaMenu.solutions.insights.title"), href: "#features" },
    { label: t("megaMenu.solutions.security.title"), href: "#features" },
  ];

  return (
    <Fragment>
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-label={t("navbar.menu")}
        aria-expanded={open}
        className="lp-icon-button lp-mobile-trigger"
      >
        <Menu size={18} />
      </button>

      {mounted && createPortal(
        <div
          className={`lp-page lp-mobile-drawer${shown ? " is-open" : ""}`}
          role="dialog"
          aria-label={t("navbar.menu")}
          aria-modal="true"
        >
          <div className="lp-mobile-drawer-scrim" onClick={close} />
          <div className="lp-mobile-drawer-panel">
            <button type="button" onClick={close} aria-label={t("navbar.closeMenu")} className="lp-icon-button lp-mobile-close">
              <X size={18} />
            </button>

            <nav aria-label={t("navbar.menu")} className="lp-mobile-drawer-links">
              {items.map((item) => (
                <a key={item.href} href={item.href} onClick={close}>{item.label}</a>
              ))}
            </nav>

            <DrawerGroup
              label={t("navbar.products")}
              open={productsOpen}
              onToggle={() => setProductsOpen((current) => !current)}
            >
              <div className="lp-mobile-drawer-group-body">
                {products.map((product) => (
                  <a key={product.key} href={product.url} target="_blank" rel="noopener noreferrer">
                    <LogoMarkTile variant={product.logoVariant} size={18} />
                    <span>{product.name}</span>
                  </a>
                ))}
              </div>
            </DrawerGroup>

            <DrawerGroup
              label={t("navbar.solutions")}
              open={solutionsOpen}
              onToggle={() => setSolutionsOpen((current) => !current)}
            >
              <div className="lp-mobile-drawer-group-body">
                {solutions.map((item) => (
                  <a key={item.label} href={item.href} onClick={close}>
                    <span>{item.label}</span>
                  </a>
                ))}
              </div>
            </DrawerGroup>

            <div className="lp-mobile-drawer-actions">
              {!isAuthenticated && (
                <Link to="/login" onClick={close} className="lp-login-link gap-2">
                  {t("navbar.login")}<ArrowRight size={15} />
                </Link>
              )}
              <LandingButton href={authTarget.primaryHref} className="lp-full-button">{authTarget.primaryLabel}</LandingButton>
            </div>
          </div>
        </div>,
        document.body,
      )}
    </Fragment>
  );
}
