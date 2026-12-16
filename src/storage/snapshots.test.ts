import { describe, expect, it } from "vitest";
import {
  MIN_REWRITE_MS,
  loadSnapshots,
  normalizeSnapshot,
  saveSnapshot,
  snapshotFromView,
  snapshotKey,
  type ClassSnapshot,
} from "./snapshots";
import { createMemoryStore } from "./store";

const URL_A = "https://school.managebac.com/student/classes/101/core_tasks";
const URL_B = "https://school.managebac.com/student/classes/202/core_tasks";

function make(overrides: Partial<ClassSnapshot> = {}): ClassSnapshot {
  return {
    version: 1,
    classId: "101",
    name: "Physics HL",
    level: "HL",
    grade: 6,
    percent: 78.4,
    nextGrade: 7,
    pointsToNext: 6.6,
    url: URL_A,
    updatedAt: 1_000_000,
    ...overrides,
  };
}

describe("snapshots", () => {
  it("saves and loads a snapshot", async () => {
    const store = createMemoryStore();
    expect(await saveSnapshot(store, make())).toBe(true);
    expect(await loadSnapshots(store)).toEqual([make()]);
  });

  it("loads only snapshot entries, sorted by name", async () => {
    const store = createMemoryStore();
    await store.set("global", { version: 1, timezone: 2, tone: "mono", mode: "light" });
    await store.set("class:101", { version: 1 });
    await saveSnapshot(store, make({ classId: "202", name: "Math AA HL", url: URL_B }));
    await saveSnapshot(store, make());
    const loaded = await loadSnapshots(store);
    expect(loaded.map((s) => s.name)).toEqual(["Math AA HL", "Physics HL"]);
  });

  it("skips damaged entries when loading", async () => {
    const store = createMemoryStore();
    await store.set(snapshotKey("101"), { classId: "101", name: "Broken" });
    await saveSnapshot(store, make({ classId: "202", url: URL_B }));
    expect((await loadSnapshots(store)).map((s) => s.classId)).toEqual(["202"]);
  });

  it("rejects malformed snapshots", () => {
    expect(normalizeSnapshot(null)).toBeNull();
    expect(normalizeSnapshot({})).toBeNull();
    expect(normalizeSnapshot(make({ classId: "abc" }))).toBeNull();
    expect(normalizeSnapshot(make({ name: "   " }))).toBeNull();
    expect(normalizeSnapshot(make({ grade: 9 }))).toBeNull();
    expect(normalizeSnapshot(make({ grade: 5.5 }))).toBeNull();
    expect(normalizeSnapshot(make({ percent: Number.NaN }))).toBeNull();
    expect(normalizeSnapshot(make({ updatedAt: Number.POSITIVE_INFINITY }))).toBeNull();
  });

  it("only accepts https ManageBac addresses", () => {
    expect(normalizeSnapshot(make({ url: "javascript:alert(1)" }))).toBeNull();
    expect(normalizeSnapshot(make({ url: "http://school.managebac.com/student/classes/101" }))).toBeNull();
    expect(normalizeSnapshot(make({ url: "https://managebac.com.evil.example/x" }))).toBeNull();
    expect(normalizeSnapshot(make({ url: "https://evilmanagebac.com/x" }))).toBeNull();
    expect(normalizeSnapshot(make({ url: "https://managebac.com/student/classes/101" }))).not.toBeNull();
  });

  it("refuses to save a malformed snapshot", async () => {
    const store = createMemoryStore();
    expect(await saveSnapshot(store, make({ grade: 12 }))).toBe(false);
    expect(await loadSnapshots(store)).toEqual([]);
  });

  it("keeps a class that has no grades yet", async () => {
    const store = createMemoryStore();
    await saveSnapshot(store, make({ grade: null, percent: null, nextGrade: null, pointsToNext: null }));
    expect((await loadSnapshots(store))[0]).toMatchObject({ grade: null, percent: null });
  });

  it("does not replace a real grade with an empty scrape", async () => {
    const store = createMemoryStore();
    await saveSnapshot(store, make());
    const saved = await saveSnapshot(
      store,
      make({ grade: null, percent: null, nextGrade: null, pointsToNext: null, updatedAt: 2_000_000 }),
    );
    expect(saved).toBe(false);
    expect((await loadSnapshots(store))[0]).toEqual(make());
  });

  it("replaces a snapshot when the grade changes, even straight away", async () => {
    const store = createMemoryStore();
    await saveSnapshot(store, make());
    const saved = await saveSnapshot(store, make({ grade: 7, percent: 87, nextGrade: null, pointsToNext: null, updatedAt: 1_000_500 }));
    expect(saved).toBe(true);
    expect((await loadSnapshots(store))[0]).toMatchObject({ grade: 7, percent: 87, updatedAt: 1_000_500 });
  });

  it("skips an unchanged snapshot written moments ago", async () => {
    const store = createMemoryStore();
    await saveSnapshot(store, make());
    const saved = await saveSnapshot(store, make({ updatedAt: 1_000_000 + MIN_REWRITE_MS - 1 }));
    expect(saved).toBe(false);
    expect((await loadSnapshots(store))[0]?.updatedAt).toBe(1_000_000);
  });

  it("refreshes the timestamp of an unchanged snapshot after a while", async () => {
    const store = createMemoryStore();
    await saveSnapshot(store, make());
    const saved = await saveSnapshot(store, make({ updatedAt: 1_000_000 + MIN_REWRITE_MS }));
    expect(saved).toBe(true);
    expect((await loadSnapshots(store))[0]?.updatedAt).toBe(1_000_000 + MIN_REWRITE_MS);
  });

  it("builds a snapshot from a view", () => {
    const view = {
      title: "Physics HL",
      matchedSubject: "Physics",
      levelUsed: "HL" as const,
      grade: 6,
      percent: 78.4,
      next: { grade: 7, needed: 6.6 },
    };
    expect(snapshotFromView(view, "101", URL_A, 1_000_000)).toEqual(make());
  });

  it("builds a snapshot for a top grade and for a class with no title", () => {
    const view = { title: null, matchedSubject: "Chemistry", levelUsed: null, grade: 7, percent: 91, next: null };
    expect(snapshotFromView(view, "101", URL_A, 5)).toMatchObject({
      name: "Chemistry",
      level: null,
      nextGrade: null,
      pointsToNext: null,
    });
    expect(snapshotFromView({ ...view, matchedSubject: null }, "101", URL_A, 5).name).toBe("Untitled class");
  });
});