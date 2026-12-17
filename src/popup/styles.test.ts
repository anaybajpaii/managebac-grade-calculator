import { describe, expect, it } from "vitest";
import { TONES } from "../appearance";
import { POPUP_STYLES } from "./styles";

describe("popup styles", () => {
  it("reuses every tone and the dark rules from the overlay", () => {
    for (const tone of TONES) expect(POPUP_STYLES).toContain(`.root[data-tone="${tone.id}"]`);
    expect(POPUP_STYLES).toContain('.root[data-mode="dark"]');
  });

  it("loads the bundled font from inside the extension", () => {
    expect(POPUP_STYLES).toContain('url("fonts/nunito.woff2")');
    expect(POPUP_STYLES).toContain('url("fonts/nunito-italic.woff2")');
  });
});