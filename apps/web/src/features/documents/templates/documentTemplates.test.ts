import { describe, expect, it } from "vitest";
import { DOCUMENT_TEMPLATES } from "./documentTemplates";

describe("document templates", () => {
  it("offers 64 unique starter documents after the 30-template expansion", () => {
    expect(DOCUMENT_TEMPLATES).toHaveLength(64);
    expect(new Set(DOCUMENT_TEMPLATES.map((template) => template.id)).size).toBe(64);
  });

  it("builds a non-empty Tiptap document for every starter", () => {
    for (const template of DOCUMENT_TEMPLATES) {
      const document = template.build();
      expect(document.type, template.id).toBe("doc");
      expect(document.content.length, template.id).toBeGreaterThan(0);
    }
  });

  it("gives every newly added starter its own gallery copy", () => {
    const additions = DOCUMENT_TEMPLATES.slice(-30);
    expect(additions).toHaveLength(30);
    expect(additions.every((template) => Boolean(template.name?.trim()))).toBe(true);
    expect(additions.every((template) => Boolean(template.description?.trim()))).toBe(true);
  });
});
