import type { OverlayView } from "../ui/view-model";
import type { KeyValueStore } from "./store";

export const SNAPSHOT_PREFIX = "snapshot:";
export const MIN_REWRITE_MS = 10_000;

export interface ClassSnapshot {
  version: 1;
  classId: string;
  name: string;
  level: "SL" | "HL" | null;
  grade: number | null;
  percent: number | null;
  nextGrade: number | null;
  pointsToNext: number | null;
  url: string;
  updatedAt: number;
}

export type SnapshotSource = Pick<OverlayView, "title" | "matchedSubject" | "levelUsed" | "grade" | "percent" | "next">;

export function snapshotKey(classId: string): string {
  return `${SNAPSHOT_PREFIX}${classId}`;
}

function isManageBacUrl(value: string): boolean {
  try {
    const url = new URL(value);
    return url.protocol === "https:" && (url.hostname === "managebac.com" || url.hostname.endsWith(".managebac.com"));
  } catch {
    return false;
  }
}

function isLevel(value: unknown): value is "SL" | "HL" | null {
  return value === null || value === "SL" || value === "HL";
}

function isGradeOrNull(value: unknown): value is number | null {
  return value === null || (typeof value === "number" && Number.isInteger(value) && value >= 1 && value <= 7);
}

function isNumberOrNull(value: unknown): value is number | null {
  return value === null || (typeof value === "number" && Number.isFinite(value));
}

export function normalizeSnapshot(raw: unknown): ClassSnapshot | null {
  if (typeof raw !== "object" || raw === null) return null;
  const { classId, name, level, grade, percent, nextGrade, pointsToNext, url, updatedAt } = raw as Record<string, unknown>;
  if (typeof classId !== "string" || !/^\d+$/.test(classId)) return null;
  if (typeof name !== "string" || name.trim() === "") return null;
  if (!isLevel(level)) return null;
  if (!isGradeOrNull(grade) || !isGradeOrNull(nextGrade)) return null;
  if (!isNumberOrNull(percent) || !isNumberOrNull(pointsToNext)) return null;
  if (typeof url !== "string" || !isManageBacUrl(url)) return null;
  if (typeof updatedAt !== "number" || !Number.isFinite(updatedAt)) return null;
  return { version: 1, classId, name: name.trim(), level, grade, percent, nextGrade, pointsToNext, url, updatedAt };
}

export function snapshotFromView(view: SnapshotSource, classId: string, url: string, now: number): ClassSnapshot {
  return {
    version: 1,
    classId,
    name: view.title ?? view.matchedSubject ?? "Untitled class",
    level: view.levelUsed,
    grade: view.grade,
    percent: view.percent,
    nextGrade: view.next?.grade ?? null,
    pointsToNext: view.next?.needed ?? null,
    url,
    updatedAt: now,
  };
}

function sameValues(a: ClassSnapshot, b: ClassSnapshot): boolean {
  return (
    a.name === b.name &&
    a.level === b.level &&
    a.grade === b.grade &&
    a.percent === b.percent &&
    a.nextGrade === b.nextGrade &&
    a.pointsToNext === b.pointsToNext
  );
}

export async function saveSnapshot(store: KeyValueStore, snapshot: ClassSnapshot): Promise<boolean> {
  const next = normalizeSnapshot(snapshot);
  if (!next) return false;
  const existing = normalizeSnapshot(await store.get(snapshotKey(next.classId)));
  if (existing) {
    if (next.percent === null && existing.percent !== null) return false;
    if (sameValues(existing, next) && Math.abs(next.updatedAt - existing.updatedAt) < MIN_REWRITE_MS) return false;
  }
  await store.set(snapshotKey(next.classId), next);
  return true;
}

export async function loadSnapshots(store: KeyValueStore): Promise<ClassSnapshot[]> {
  const raw = await store.list(SNAPSHOT_PREFIX);
  const result: ClassSnapshot[] = [];
  for (const value of Object.values(raw)) {
    const snapshot = normalizeSnapshot(value);
    if (snapshot) result.push(snapshot);
  }
  return result.sort((a, b) => a.name.localeCompare(b.name) || a.classId.localeCompare(b.classId));
}