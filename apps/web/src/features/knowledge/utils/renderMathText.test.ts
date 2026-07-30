import { describe, expect, it } from "vitest";
import { hasMath, renderMathText } from "./renderMathText";

/**
 * Question text is written by an assistant and read by a student, so this renderer is a
 * role-crossing trust boundary as well as a formatting helper. The security tests below are the
 * point of the file; the formatting ones exist so a future tightening of the sanitizer cannot
 * quietly break ordinary questions.
 */

describe("hasMath", () => {
  it("is false for prose, so the common case never reaches the HTML branch", () => {
    expect(hasMath("Objasnite razliku između steka i reda.")).toBe(false);
  });

  it("is false for a lone dollar sign, because currency is more common here than broken LaTeX", () => {
    expect(hasMath("Cena licence je 500$ godišnje.")).toBe(false);
  });

  it("detects inline and display spans", () => {
    expect(hasMath(String.raw`Izračunajte $x^2$.`)).toBe(true);
    expect(hasMath(String.raw`$$\int_0^1 x\,dx$$`)).toBe(true);
  });
});

describe("renderMathText — formatting", () => {
  it("renders a formula and leaves the prose around it as text", () => {
    const html = renderMathText(String.raw`Izračunajte $x^2$ za x=3.`);
    expect(html).toContain("Izračunajte ");
    expect(html).toContain(" za x=3.");
    expect(html).toContain("katex");
  });

  it("treats $$…$$ as display math, not as two inline spans", () => {
    const html = renderMathText(String.raw`$$\frac{a}{b}$$`);
    expect(html).toContain("katex-display");
  });

  it("leaves an unpaired dollar sign alone instead of eating the rest of the question", () => {
    const html = renderMathText("Cena je 500$ i to je sve.");
    expect(html).not.toContain("katex");
    expect(html).toContain("500$ i to je sve.");
  });

  it("escapes HTML in the prose, so a question cannot inject markup around its math", () => {
    const html = renderMathText(String.raw`<img src=x onerror=alert(1)> i $x^2$`);
    expect(html).not.toContain("<img");
    expect(html).toContain("&lt;img");
  });

  it("escapes HTML even when the text contains no math at all", () => {
    expect(renderMathText("<script>alert(1)</script>")).not.toContain("<script");
  });

  it("renders an empty delimiter pair as literal text rather than as a formula", () => {
    const html = renderMathText("prazno $$ ovde");
    expect(html).not.toContain("katex");
    expect(html).toContain("$$");
  });

  it("does not throw on malformed LaTeX; it degrades to an inline error node", () => {
    // A typo during a live exam must not blank the question.
    expect(() => renderMathText(String.raw`$\frac{1}{$`)).not.toThrow();
  });

  it("renders several formulas in one question", () => {
    const html = renderMathText(String.raw`Ako je $a=1$ i $b=2$, koliko je $a+b$?`);
    expect(html.match(/class="katex"/g)?.length).toBe(3);
  });
});

describe("renderMathText — trust boundary", () => {
  // Each of these is a KaTeX command that can emit real HTML when `trust` is enabled. The
  // assertion is deliberately about SINKS, not about the absence of the string: a refused command
  // still echoes its own source into the MathML <annotation> element, so `javascript:` legitimately
  // appears as inert text. What must never appear is something that can act on it.
  const attacks = [
    String.raw`$\href{javascript:alert(1)}{klikni}$`,
    String.raw`$\url{javascript:alert(1)}$`,
    String.raw`$\includegraphics{http://evil.test/x.png}$`,
    String.raw`$\htmlClass{evil}{x}$`,
    String.raw`$\htmlData{x=1}{y}$`,
  ];

  it.each(attacks)("renders %s without any executable sink", (input) => {
    const html = renderMathText(input);
    expect(html).not.toMatch(/<a[^>]*href/i);
    expect(html).not.toMatch(/<script/i);
    expect(html).not.toMatch(/<img/i);
    expect(html).not.toMatch(/\son\w+\s*=/i);
  });

  it("does not let a formula smuggle a script tag through the math branch", () => {
    const html = renderMathText(String.raw`$x$ <script>alert(1)</script>`);
    expect(html).not.toContain("<script");
  });

  it("keeps the MathML that accessibility depends on", () => {
    // The sanitizer runs with the MathML profile enabled; without it KaTeX's screen-reader markup
    // would be stripped and the formula would be announced as a pile of loose characters.
    expect(renderMathText(String.raw`$x^2$`)).toContain("<math");
  });
});
