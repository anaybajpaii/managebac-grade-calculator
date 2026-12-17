import type { ClassSnapshot } from "../storage/snapshots";

export const EXPECTED_CLASSES = 6;
export const MAX_TOTAL = 42;

const MINUTE = 60_000;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;

export interface HubRow {
  classId: string;
  name: string;
  levelTag: string | null;
  url: string;
  hasGrade: boolean;
  gradeText: string;
  percentText: string;
  nextText: string;
  ageText: string;
  fullTime: string;
  updatedAt: number;
}

export interface HubSummary {
  classes: number;
  counted: number;
  total: number;
  totalText: string;
  outOfText: string;
  note: string;
  complete: boolean;
}

export interface HubModel {
  rows: HubRow[];
  summary: HubSummary;
}

function plural(count: number, one: string, many: string): string {
  return count === 1 ? one : many;
}

export function formatAge(now: number, then: number): string {
  const diff = Math.max(0, now - then);
  if (diff < MINUTE) return "just now";
  if (diff < HOUR) return `${Math.floor(diff / MINUTE)}m ago`;
  if (diff < DAY) return `${Math.floor(diff / HOUR)}h ago`;
  if (diff < 2 * DAY) return "yesterday";
  if (diff < 7 * DAY) return `${Math.floor(diff / DAY)}d ago`;
  const date = new Date(then);
  const sameYear = date.getFullYear() === new Date(now).getFullYear();
  return date.toLocaleDateString(
    "en-US",
    sameYear ? { month: "short", day: "numeric" } : { month: "short", day: "numeric", year: "numeric" },
  );
}

export function formatFull(then: number): string {
  return new Date(then).toLocaleString(undefined, { dateStyle: "medium", timeStyle: "short" });
}

function roundUpTenth(value: number): number {
  return Math.ceil(Number((value * 10).toFixed(6))) / 10;
}

function nextText(snapshot: ClassSnapshot): string {
  if (snapshot.grade === null) return "No grades yet";
  if (snapshot.nextGrade !== null && snapshot.pointsToNext !== null) {
    return `${Math.max(0.1, roundUpTenth(snapshot.pointsToNext)).toFixed(1)}% to a ${snapshot.nextGrade}`;
  }
  return snapshot.grade === 7 ? "Top grade" : "";
}

export function summarize(snapshots: ClassSnapshot[]): HubSummary {
  const classes = snapshots.length;
  const graded = snapshots.filter((s) => s.grade !== null);
  const counted = graded.length;
  const total = graded.reduce((sum, s) => sum + (s.grade ?? 0), 0);
  const base = { classes, counted, total };

  if (classes === 0) {
    return { ...base, totalText: "–", outOfText: `/ ${MAX_TOTAL}`, note: "Open a class's Tasks page to add it here.", complete: false };
  }
  if (classes === EXPECTED_CLASSES && counted === EXPECTED_CLASSES) {
    return { ...base, totalText: String(total), outOfText: `/ ${MAX_TOTAL}`, note: `All ${EXPECTED_CLASSES} classes counted.`, complete: true };
  }
  if (classes > EXPECTED_CLASSES) {
    return {
      ...base,
      totalText: String(total),
      outOfText: "",
      note: `${classes} classes saved. Remove the ones you no longer take with × to get a total out of ${MAX_TOTAL}.`,
      complete: false,
    };
  }
  const waiting = EXPECTED_CLASSES - classes;
  const empty = classes - counted;
  let note = `${counted} of ${EXPECTED_CLASSES} classes counted so far.`;
  if (waiting > 0) note += ` Open ${waiting} more ${plural(waiting, "class", "classes")} to finish your total.`;
  if (empty > 0) note += ` ${empty} ${plural(empty, "class has", "classes have")} no grades yet.`;
  return { ...base, totalText: String(total), outOfText: "so far", note, complete: false };
}

export function buildHub(snapshots: ClassSnapshot[], now: number): HubModel {
  const rows = snapshots.map((s): HubRow => ({
    classId: s.classId,
    name: s.name,
    levelTag: s.level && !/\b(HL|SL)\b/i.test(s.name) ? s.level : null,
    url: s.url,
    hasGrade: s.grade !== null,
    gradeText: s.grade === null ? "–" : String(s.grade),
    percentText: s.percent === null ? "" : `${s.percent.toFixed(1)}%`,
    nextText: nextText(s),
    ageText: formatAge(now, s.updatedAt),
    fullTime: formatFull(s.updatedAt),
    updatedAt: s.updatedAt,
  }));
  return { rows, summary: summarize(snapshots) };
}