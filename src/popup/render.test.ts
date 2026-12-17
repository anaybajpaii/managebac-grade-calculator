// @vitest-environment jsdom
import { beforeEach, describe, expect, it, vi } from "vitest";
import { buildHub } from "../hub/model";
import type { ClassSnapshot } from "../storage/snapshots";
import { EMPTY_NOTE, FOOTER_NOTE, renderHub } from "./render";

const NOW = Date.UTC(2026, 11, 16, 12, 0, 0);
const URL = "https://school.managebac.com/student/classes/101/core_tasks";

function snap(id: number, overrides: Partial<ClassSnapshot> = {}): ClassSnapshot {
  return {
    version: 1,
    classId: String(id),
    name: `Class ${id}`,
    level: "HL",
    grade: 6,
    percent: 78.4,
    nextGrade: 7,
    pointsToNext: 6.6,
    url: URL,
    updatedAt: NOW - 5 * 60_000,
    ...overrides,
  };
}

function render(snapshots: ClassSnapshot[], onRemove = vi.fn()): HTMLElement {
  const root = renderHub(document, buildHub(snapshots, NOW), { tone: "mono", mode: "light" }, { onRemove });
  document.body.replaceChildren(root);
  return root;
}

describe("hub popup", () => {
  beforeEach(() => {
    document.body.replaceChildren();
  });

  it("shows the empty state before any class is loaded", () => {
    const root = render([]);
    expect(root.textContent).toContain(EMPTY_NOTE);
    expect(root.querySelector(".tnum")?.textContent).toBe("–/ 42");
    expect(root.querySelectorAll(".crow")).toHaveLength(0);
  });

  it("shows each class with its grade, percentage, gap and a small timestamp", () => {
    const root = render([snap(1, { name: "Physics HL" })]);
    expect(root.querySelector(".cname")?.textContent).toBe("Physics HL");
    expect(root.querySelector(".cmeta")?.textContent).toBe("78.4% · 6.6% to a 7");
    expect(root.querySelector(".cgrade b")?.textContent).toBe("6");
    const time = root.querySelector("time");
    expect(time?.textContent).toBe("5m ago");
    expect(time?.getAttribute("title")).toContain("2026");
  });

  it("shows the total out of 42 for six classes", () => {
    const root = render(Array.from({ length: 6 }, (_, i) => snap(i + 1)));
    expect(root.querySelectorAll(".crow")).toHaveLength(6);
    expect(root.querySelector(".tnum")?.textContent).toBe("36/ 42");
    expect(root.querySelector(".tot .small")?.textContent).toBe("All 6 classes counted.");
  });

  it("explains that it updates when a class is opened", () => {
    expect(render([snap(1)]).querySelector(".foot")?.textContent).toBe(FOOTER_NOTE);
  });

  it("links each class to its page", () => {
    const link = render([snap(1)]).querySelector("a");
    expect(link?.getAttribute("href")).toBe(URL);
    expect(link?.getAttribute("target")).toBe("_blank");
    expect(link?.getAttribute("rel")).toBe("noopener noreferrer");
  });

  it("marks a class without grades", () => {
    const root = render([snap(1, { grade: null, percent: null, nextGrade: null, pointsToNext: null })]);
    expect(root.querySelector(".crow")?.classList.contains("none")).toBe(true);
    expect(root.querySelector(".cmeta")?.textContent).toBe("No grades yet");
    expect(root.querySelector(".cgrade b")?.textContent).toBe("–");
  });

  it("removes a class through the cross button", () => {
    const onRemove = vi.fn();
    const root = render([snap(1), snap(2)], onRemove);
    root.querySelectorAll<HTMLButtonElement>("button.x")[1]?.click();
    expect(onRemove).toHaveBeenCalledWith("2");
  });

  it("labels the cross button with the class name", () => {
    const root = render([snap(1, { name: "Economics HL" })]);
    expect(root.querySelector("button.x")?.getAttribute("aria-label")).toBe("Remove Economics HL from the hub");
  });

  it("treats class names as text, never as markup", () => {
    const root = render([snap(1, { name: "<img src=x onerror=alert(1)>" })]);
    expect(root.querySelector("img")).toBeNull();
    expect(root.querySelector(".cname")?.firstChild?.textContent).toBe("<img src=x onerror=alert(1)>");
  });

  it("applies the chosen tone and brightness", () => {
    const root = renderHub(document, buildHub([], NOW), { tone: "clay", mode: "dark" }, { onRemove: vi.fn() });
    expect(root.dataset.tone).toBe("clay");
    expect(root.dataset.mode).toBe("dark");
  });
});