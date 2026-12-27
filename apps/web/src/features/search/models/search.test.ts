import { describe, expect, it } from "vitest";
import { fold, rank, sitemap, type SearchItem } from "./search";

const item = (id: string, label: string, kind: SearchItem["kind"] = "page", detail?: string): SearchItem => ({ id, label, kind, detail, icon: null });

describe("search", () => {
  it("ignores case and diacritics", () => {
    expect(fold("Đorđe Čučić Šid")).toBe("djordje cucic sid");
  });

  it("puts a start of label before a match inside it, and the best kind on top", () => {
    const found = rank([item("a", "Red za ocenjivanje"), item("b", "Ocenjivanje"), item("c", "Ocena teme", "action")], "ocen");
    expect(found.map((group) => group.kind)).toEqual(["page", "action"]);
    expect(found[0].items.map((entry) => entry.id)).toEqual(["b", "a"]);
  });

  it("finds a page by the menu it is in, and nothing for an empty query", () => {
    const pages = [item("a", "Termini", "page", "Prisustvo › Pregledi")];
    expect(rank(pages, "prisustvo termini")[0].items).toHaveLength(1);
    expect(rank(pages, "  ")).toEqual([]);
  });

  it("gathers the single pages into the first group and drops disabled ones", () => {
    const groups = sitemap([
      { kind: "item", item: { label: "Pregled", to: "/", icon: null } },
      { kind: "group", group: { key: "g", label: "Nastava", icon: null, items: [{ label: "Predmeti", to: "/s", icon: null }, { label: "Kasnije", to: "/l", icon: null, disabled: true }] } },
    ], "Početna");
    expect(groups.map((group) => group.title)).toEqual(["Početna", "Nastava"]);
    expect(groups[1].items.map((entry) => entry.label)).toEqual(["Predmeti"]);
  });
});
