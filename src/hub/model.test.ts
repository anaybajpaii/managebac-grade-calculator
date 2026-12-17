import { describe, expect, it } from "vitest";
import type { ClassSnapshot } from "../storage/snapshots";
import { buildHub, formatAge, formatFull, summarize } from "./model";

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
    updatedAt: NOW,
    ...overrides,
  };
}

function classes(count: number, grade: number | null = 6): ClassSnapshot[] {
  return Array.from({ length: count }, (_, i) => snap(i + 1, { grade }));
}

describe("formatAge", () => {
  it("handles recent times", () => {
    expect(formatAge(NOW, NOW - 30_000)).toBe("just now");
    expect(formatAge(NOW, NOW - 5 * 60_000)).toBe("5m ago");
    expect(formatAge(NOW, NOW - 3 * 3_600_000)).toBe("3h ago");
    expect(formatAge(NOW, NOW - 30 * 3_600_000)).toBe("yesterday");
    expect(formatAge(NOW, NOW - 3 * 86_400_000)).toBe("3d ago");
  });

  it("treats a time in the future as just now", () => {
    expect(formatAge(NOW, NOW + 600_000)).toBe("just now");
  });

  it("uses a date for older times, with the year only when it differs", () => {
    expect(formatAge(NOW, Date.UTC(2026, 10, 1, 12))).toMatch(/^[A-Z][a-z]{2} \d{1,2}$/);
    expect(formatAge(NOW, Date.UTC(2025, 5, 10, 12))).toMatch(/^[A-Z][a-z]{2} \d{1,2}, 2025$/);
  });
});

describe("formatFull", () => {
  it("gives a readable date and time", () => {
    expect(formatFull(NOW)).toContain("2026");
  });
});

describe("summarize", () => {
  it("shows a dash before any class is loaded", () => {
    expect(summarize([])).toMatchObject({ totalText: "–", outOfText: "/ 42", complete: false, classes: 0 });
  });

  it("totals out of 42 once all six classes are counted", () => {
    const result = summarize([...classes(5, 6), snap(6, { grade: 7 })]);
    expect(result).toMatchObject({ total: 37, totalText: "37", outOfText: "/ 42", complete: true, counted: 6 });
    expect(result.note).toBe("All 6 classes counted.");
  });

  it("says how many classes are still to open", () => {
    const result = summarize(classes(4));
    expect(result).toMatchObject({ total: 24, outOfText: "so far", complete: false });
    expect(result.note).toBe("4 of 6 classes counted so far. Open 2 more classes to finish your total.");
  });

  it("uses singular wording for one class left", () => {
    expect(summarize(classes(5)).note).toContain("Open 1 more class to finish");
  });

  it("does not count a class that has no grades yet", () => {
    const result = summarize([...classes(5, 6), snap(6, { grade: null, percent: null, nextGrade: null, pointsToNext: null })]);
    expect(result).toMatchObject({ total: 30, counted: 5, complete: false });
    expect(result.note).toBe("5 of 6 classes counted so far. 1 class has no grades yet.");
  });

  it("asks you to remove old classes when there are more than six", () => {
    const result = summarize(classes(8));
    expect(result.outOfText).toBe("");
    expect(result.complete).toBe(false);
    expect(result.note).toContain("8 classes saved");
  });
});

describe("buildHub", () => {
  it("builds the text shown for each class", () => {
    const { rows } = buildHub([snap(1, { name: "Physics", level: "HL" })], NOW);
    expect(rows[0]).toMatchObject({
      name: "Physics",
      levelTag: "HL",
      hasGrade: true,
      gradeText: "6",
      percentText: "78.4%",
      nextText: "6.6% to a 7",
      ageText: "just now",
      url: URL,
    });
  });

  it("does not repeat the level when the name already has it", () => {
    expect(buildHub([snap(1, { name: "Physics HL" })], NOW).rows[0]?.levelTag).toBeNull();
    expect(buildHub([snap(1, { name: "Physics", level: null })], NOW).rows[0]?.levelTag).toBeNull();
  });

  it("rounds the gap up so it never reads as zero", () => {
    expect(buildHub([snap(1, { pointsToNext: 0.04 })], NOW).rows[0]?.nextText).toBe("0.1% to a 7");
    expect(buildHub([snap(1, { pointsToNext: 6.6 })], NOW).rows[0]?.nextText).toBe("6.6% to a 7");
  });

  it("marks the top grade", () => {
    const row = buildHub([snap(1, { grade: 7, nextGrade: null, pointsToNext: null })], NOW).rows[0];
    expect(row).toMatchObject({ gradeText: "7", nextText: "Top grade" });
  });

  it("handles a class with no grades yet", () => {
    const row = buildHub([snap(1, { grade: null, percent: null, nextGrade: null, pointsToNext: null })], NOW).rows[0];
    expect(row).toMatchObject({ hasGrade: false, gradeText: "–", percentText: "", nextText: "No grades yet" });
  });

  it("includes the summary", () => {
    expect(buildHub(classes(6), NOW).summary.totalText).toBe("36");
  });
});