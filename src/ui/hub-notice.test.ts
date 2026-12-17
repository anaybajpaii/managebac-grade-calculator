// @vitest-environment jsdom
import { beforeEach, describe, expect, it, vi } from "vitest";
import { mountHubNotice, NOTICE_STYLES } from "./hub-notice";

function host(): HTMLElement | null {
  return document.querySelector("[data-grade-calculator-notice]");
}

describe("hub notice", () => {
  beforeEach(() => {
    document.body.replaceChildren();
  });

  it("explains where the hub is", () => {
    mountHubNotice(document, { tone: "mono", mode: "light" }, () => undefined);
    const text = host()?.shadowRoot?.textContent ?? "";
    expect(text).toContain("Grade Hub");
    expect(text).toContain("top right of Chrome");
    expect(text).toContain("pin it");
  });

  it("uses the chosen colour tone and brightness", () => {
    mountHubNotice(document, { tone: "olive", mode: "dark" }, () => undefined);
    const root = host()?.shadowRoot?.querySelector<HTMLElement>(".root");
    expect(root?.dataset.tone).toBe("olive");
    expect(root?.dataset.mode).toBe("dark");
  });

  it("calls the handler when dismissed", () => {
    const onDismiss = vi.fn();
    mountHubNotice(document, { tone: "mono", mode: "light" }, onDismiss);
    host()?.shadowRoot?.querySelector<HTMLButtonElement>("button")?.click();
    expect(onDismiss).toHaveBeenCalledTimes(1);
  });

  it("removes itself on destroy", () => {
    const notice = mountHubNotice(document, { tone: "mono", mode: "light" }, () => undefined);
    notice.destroy();
    expect(host()).toBeNull();
  });

  it("comes back if the page replaces its body", () => {
    const notice = mountHubNotice(document, { tone: "mono", mode: "light" }, () => undefined);
    document.body.replaceChildren();
    expect(host()).toBeNull();
    notice.attach();
    expect(host()).not.toBeNull();
  });

  it("sits at the top right, away from the grade tab", () => {
    expect(NOTICE_STYLES).toContain(":host { top: 16px; right: 16px; bottom: auto; }");
  });
});