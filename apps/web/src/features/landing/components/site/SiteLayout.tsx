import type { ReactNode } from "react";
import { Navbar } from "../navbar/Navbar";
import { Footer } from "../footer/Footer";
import { BackToTop } from "../footer/BackToTop";
import "../../styles/site.css";

/** Frame of every public page: one header, one footer, the same paper. */
export function SiteLayout({ className = "", children }: { className?: string; children: ReactNode }) {
  return (
    <div className={`site ${className}`.trim()}>
      <Navbar />
      <main>{children}</main>
      <Footer />
      <BackToTop />
    </div>
  );
}
