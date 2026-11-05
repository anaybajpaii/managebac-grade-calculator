import type { ClassInfo, PageWeight, ScrapedTask, ScrapedTasks } from "./types";

const POINTS = /^\s*(-?\d+(?:[.,]\d+)?)\s*\/\s*(\d+(?:[.,]\d+)?)\s*(?:pts?|points?)?\s*$/i;
const TYPE_LABEL = /^(summative|formative)$/i;
const UNCATEGORISED = "Uncategorised";

function clean(text: string | null | undefined): string {
  return (text ?? "").replace(/\s+/g, " ").trim();
}

function toNumber(text: string): number {
  return Number(text.replace(",", "."));
}

export function parsePoints(text: string): { score: number; max: number } | null {
  const match = text.match(POINTS);
  if (!match) return null;
  const score = toNumber(match[1] ?? "");
  const max = toNumber(match[2] ?? "");
  if (!Number.isFinite(score) || !Number.isFinite(max) || max <= 0) return null;
  return { score, max };
}

const LOOSE_POINTS = /(-?\d+(?:[.,]\d+)?)\s*\/\s*(\d+(?:[.,]\d+)?)/;

// Strict parse first; then tolerate extra text such as "18 / 20 (90%)".
function readScore(card: Element): { score: number; max: number } | null {
  for (const selector of [".task-score .points", ".points", ".task-score"]) {
    const text = clean(card.querySelector(selector)?.textContent);
    if (!text) continue;
    const strict = parsePoints(text);
    if (strict) return strict;
    const match = text.match(LOOSE_POINTS);
    if (match) {
      const score = toNumber(match[1] ?? "");
      const max = toNumber(match[2] ?? "");
      if (Number.isFinite(score) && Number.isFinite(max) && max > 0) return { score, max };
    }
  }
  return null;
}

function readTitle(card: Element): string {
  return clean(
    card.querySelector(".title a")?.textContent ??
      card.querySelector(".title")?.textContent ??
      card.querySelector('a[href*="/core_tasks/"]')?.textContent,
  );
}

// Finds task cards. Old markup first; otherwise anchor on the score element and
// climb to the nearest ancestor that links to a task page.
function findCards(root: ParentNode): Element[] {
  const legacy = [...root.querySelectorAll(".fusion-card-item.short-assignment")];
  if (legacy.length > 0) return legacy;
  const found = new Set<Element>();
  for (const score of root.querySelectorAll(".points")) {
    let el: Element | null = score.parentElement;
    while (el && !el.querySelector('a[href*="core_tasks/"]')) el = el.parentElement;
    if (el) found.add(el);
  }
  return [...found];
}

export function scrapeTasks(root: ParentNode): ScrapedTasks {
  const tasks: ScrapedTask[] = [];
  let ungraded = 0;
  for (const card of findCards(root)) {
    const title = readTitle(card);
    const points = readScore(card);
    if (!points) {
      ungraded++;
      continue;
    }
    let labelEls = [...card.querySelectorAll(".label-and-due .label")];
    if (labelEls.length === 0) labelEls = [...card.querySelectorAll(".label")];
    const labels = labelEls.map((el) => clean(el.textContent)).filter(Boolean);
    const type = labels.find((label) => TYPE_LABEL.test(label)) ?? null;
    const category = labels[1] ?? labels[0] ?? UNCATEGORISED;
    tasks.push({ title, type, category, labels, score: points.score, max: points.max });
  }
  return { tasks, ungraded };
}

export function scrapeClassInfo(doc: ParentNode): ClassInfo {
  const title = clean(doc.querySelector(".f-hero__title")?.textContent);
  let level: ClassInfo["level"] = null;
  for (const badge of doc.querySelectorAll(".f-hero .badge-label")) {
    const text = clean(badge.textContent).toUpperCase();
    if (text === "HL" || text === "SL") {
      level = text;
      break;
    }
  }
  return { title, level };
}

const PERCENT_ONLY = /^\s*(\d+(?:[.,]\d+)?)\s*%\s*$/;
const HEADING = /^task categories$/i;
const HEADING_TAGS = "h1, h2, h3, h4, h5, h6, div, span, p, strong, b, th, button, a, legend";

function isLeaf(node: Element): boolean {
  return node.children.length === 0;
}

function findHeading(root: ParentNode): Element | null {
  let found: Element | null = null;
  for (const node of root.querySelectorAll(HEADING_TAGS)) {
    if (!HEADING.test(clean(node.textContent))) continue;
    found = node;
  }
  return found;
}

function percentLeaves(container: Element): Element[] {
  return [...container.querySelectorAll("*")].filter((node) => isLeaf(node) && PERCENT_ONLY.test(clean(node.textContent)));
}

export function scrapeWeights(root: ParentNode): PageWeight[] | null {
  const heading = findHeading(root);
  if (!heading) return null;

  let container: Element | null = heading;
  for (let depth = 0; depth < 6 && container; depth++) {
    container = container.parentElement;
    if (container && percentLeaves(container).length > 0) break;
  }
  if (!container) return null;
  const box = container;

  const result: PageWeight[] = [];
  const seen = new Set<string>();
  for (const leaf of percentLeaves(box)) {
    const percentText = clean(leaf.textContent);
    let name = "";
    for (let row: Element | null = leaf.parentElement; row && box.contains(row); row = row.parentElement) {
      if (percentLeaves(row).length !== 1) break;
      const residue = clean(row.textContent).replace(percentText, "").trim();
      if (residue !== "") {
        name = residue;
        break;
      }
    }
    if (name === "") name = clean(leaf.previousElementSibling?.textContent);
    if (name === "" || HEADING.test(name)) continue;
    const weight = toNumber((PERCENT_ONLY.exec(percentText)?.[1] ?? "").trim());
    if (!Number.isFinite(weight)) continue;
    const key = name.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    result.push({ name, weight });
  }
  return result.length > 0 ? result : null;
}