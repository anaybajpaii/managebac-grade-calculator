import type { Appearance } from "../appearance";
import type { HubModel, HubRow } from "../hub/model";

export interface HubHandlers {
  onRemove(classId: string): void;
}

export const EMPTY_NOTE = "No classes yet. Open a class's Tasks page on ManageBac and it will appear here.";
export const FOOTER_NOTE = "Updates each time you open a class's Tasks page.";

function el<K extends keyof HTMLElementTagNameMap>(
  doc: Document,
  tag: K,
  className?: string,
  ...children: (Node | string)[]
): HTMLElementTagNameMap[K] {
  const node = doc.createElement(tag);
  if (className) node.className = className;
  node.append(...children);
  return node;
}

function renderRow(doc: Document, row: HubRow, handlers: HubHandlers): HTMLElement {
  const name = el(doc, "div", "cname", row.name);
  if (row.levelTag) name.append(el(doc, "span", "ctag", row.levelTag));
  const meta = [row.percentText, row.nextText].filter((part) => part !== "").join(" · ");
  const info = el(doc, "div", "cinfo", name, el(doc, "div", "cmeta", meta));

  const age = el(doc, "time", undefined, row.ageText);
  age.title = row.fullTime;
  age.dateTime = new Date(row.updatedAt).toISOString();
  const grade = el(doc, "div", "cgrade", el(doc, "b", undefined, row.gradeText), age);

  const link = el(doc, "a", "cmain", info, grade);
  link.href = row.url;
  link.target = "_blank";
  link.rel = "noopener noreferrer";

  const remove = el(doc, "button", "x", "×");
  remove.type = "button";
  remove.title = "Remove from the hub. It comes back if you open the class again.";
  remove.setAttribute("aria-label", `Remove ${row.name} from the hub`);
  remove.addEventListener("click", () => handlers.onRemove(row.classId));

  return el(doc, "div", row.hasGrade ? "crow" : "crow none", link, remove);
}

export function renderHub(doc: Document, model: HubModel, appearance: Appearance, handlers: HubHandlers): HTMLElement {
  const { summary, rows } = model;

  const total = el(doc, "div", "tnum", summary.totalText);
  if (summary.outOfText) total.append(el(doc, "span", undefined, summary.outOfText));
  const totalSection = el(
    doc,
    "section",
    "tot",
    el(doc, "div", undefined, el(doc, "h3", undefined, "Total"), el(doc, "p", "small", summary.note)),
    total,
  );

  const classes = el(doc, "section", "csec", el(doc, "h3", undefined, "Classes"));
  if (rows.length === 0) classes.append(el(doc, "p", "empty", EMPTY_NOTE));
  else classes.append(el(doc, "div", "clist", ...rows.map((row) => renderRow(doc, row, handlers))));

  const root = el(
    doc,
    "div",
    "root hub",
    el(doc, "div", "ph", el(doc, "b", undefined, "Grade Hub")),
    totalSection,
    classes,
    el(doc, "div", "foot", FOOTER_NOTE),
  );
  root.dataset.tone = appearance.tone;
  root.dataset.mode = appearance.mode;
  return root;
}