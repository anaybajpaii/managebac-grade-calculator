import { describe, expect, it } from "vitest";
import manifest from "../manifest.json";
import pkg from "../package.json";

describe("manifest", () => {
  it("matches the package version", () => {
    expect(manifest.version).toBe(pkg.version);
  });

  it("asks for no more permissions than storage", () => {
    expect(manifest.permissions).toEqual(["storage"]);
    expect(manifest.content_scripts.flatMap((c) => c.matches)).toEqual(["https://*.managebac.com/*"]);
    expect(Object.keys(manifest)).not.toContain("host_permissions");
    expect(Object.keys(manifest)).not.toContain("optional_permissions");
  });

  it("opens the hub from the toolbar icon", () => {
    expect(manifest.action.default_popup).toBe("popup.html");
    expect(manifest.background.service_worker).toBe("background.js");
  });

  it("keeps the store summary within 132 characters", () => {
    expect(manifest.description.length).toBeLessThanOrEqual(132);
  });
});