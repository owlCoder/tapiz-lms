import { afterEach, describe, expect, it } from "vitest";
import { createTapizSdk } from "../src";
import { getTapizSdkConfig, resetTapizSdkConfigForTests } from "../src/config/sdkConfig";

const config = {
  baseUrls: {
    restApi: "https://api.tapiz.test/api",
    excelApi: "https://excel.tapiz.test",
    pdfApi: "https://pdf.tapiz.test",
  },
};

describe("createTapizSdk", () => {
  afterEach(() => resetTapizSdkConfigForTests());

  it("configures the SDK and returns resource clients", () => {
    const tapiz = createTapizSdk(config);

    expect(getTapizSdkConfig().baseUrls.restApi).toBe(config.baseUrls.restApi);
    expect(tapiz.auth).toBeDefined();
    expect(tapiz.subjects).toBeDefined();
    expect(tapiz.scoreSheets).toBeDefined();
  });
});
