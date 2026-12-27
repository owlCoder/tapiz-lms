import { afterEach, describe, expect, it } from "vitest";
import { pageHelp } from "./pageHelp";
import { placeCard } from "./placeCard";
import { resolveSteps } from "./resolveSteps";

const card = { width: 300, height: 200 };
const view = { width: 1200, bottom: 800 };

describe("page help", () => {
  afterEach(() => { document.body.innerHTML = ""; });

  it("puts the card below, above, or beside its target and docks it on a phone", () => {
    expect(placeCard({ top: 100, bottom: 140, left: 40, right: 300 }, card, view)).toEqual({ top: 154, left: 40 });
    expect(placeCard({ top: 600, bottom: 780, left: 40, right: 300 }, card, view)).toEqual({ top: 386, left: 40 });
    expect(placeCard({ top: 20, bottom: 790, left: 40, right: 300 }, card, view)).toEqual({ top: 20, left: 314 });
    expect(placeCard({ top: 100, bottom: 140, left: 0, right: 300 }, card, { width: 390, bottom: 800 })).toBeNull();
  });

  it("drops the steps whose part of the page is not there", () => {
    document.body.innerHTML = '<main><div data-help="title"></div><div hidden data-help="tabs"></div></main>';
    const steps = [{ topic: "a.page" }, { topic: "a.title", anchor: "title" }, { topic: "a.tabs", anchor: "tabs" }, { topic: "a.table", anchor: "table" }];
    expect(resolveSteps(steps, document.querySelector("main")!).map((step) => step.topic)).toEqual(["a.page", "a.title"]);
  });

  it("chooses the help by role and address", () => {
    expect(pageHelp("assistant", "/overview", "")[0].topic).toBe("overview.page");
    expect(pageHelp("faculty_manager", "/overview", "")[0].topic).toBe("fmOverview.page");
    expect(pageHelp("student", "/dashboard", "?subjectId=1")[0].topic).toBe("studentSubject.page");
    expect(pageHelp("student", "/dashboard", "")[0].topic).toBe("studentHome.page");
    expect(pageHelp("assistant", "/nowhere", "")).toEqual([]);
  });
});
