import type { Appearance } from "../appearance";
import { STYLES } from "./styles";

export const NOTICE_STYLES = `
:host { top: 16px; right: 16px; bottom: auto; }
.notice { box-sizing: border-box; width: 310px; max-width: calc(100vw - 32px); padding: 16px 18px 14px; background: var(--bg); color: var(--ink); border: 2px solid var(--ink); border-radius: 6px; box-shadow: 0 10px 36px rgba(0, 0, 0, .28); }
.nhead { display: flex; align-items: center; gap: 10px; margin: 0 0 8px; }
.nhead b { font: 600 17px var(--serif); }
.ntag { padding: 2px 8px; font: 700 11px var(--sans); letter-spacing: .09em; text-transform: uppercase; background: var(--tab-bg); color: var(--tab-ink); border-radius: 999px; }
.notice p { margin: 0 0 10px; font-size: 14.5px; }
.notice .small { margin: 0 0 14px; }
.notice .btns { margin: 0; }
`;

export interface HubNotice {
  attach(): void;
  destroy(): void;
}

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

export function mountHubNotice(doc: Document, appearance: Appearance, onDismiss: () => void): HubNotice {
  const host = doc.createElement("div");
  host.setAttribute("data-grade-calculator-notice", "");
  const shadow = host.attachShadow({ mode: "open" });

  const style = doc.createElement("style");
  style.textContent = STYLES + NOTICE_STYLES;

  const dismiss = el(doc, "button", "btn primary", "Got it");
  dismiss.type = "button";
  dismiss.addEventListener("click", onDismiss);

  const card = el(
    doc,
    "div",
    "notice",
    el(doc, "div", "nhead", el(doc, "span", "ntag", "New"), el(doc, "b", undefined, "Grade Hub")),
    el(
      doc,
      "p",
      undefined,
      "See every class's grade, your total and how far you are from the next grade in one place. Click the Grade Calculator icon at the top right of Chrome.",
    ),
    el(doc, "p", "small", "Can't see it? Open the puzzle-piece menu and pin it. The hub fills in as you open each class's Tasks page."),
    el(doc, "div", "btns", dismiss),
  );
  card.setAttribute("role", "dialog");
  card.setAttribute("aria-label", "New: Grade Hub");

  const root = el(doc, "div", "root", card);
  root.dataset.tone = appearance.tone;
  root.dataset.mode = appearance.mode;

  shadow.append(style, root);
  doc.body.append(host);

  return {
    attach() {
      if (!host.isConnected) doc.body.append(host);
    },
    destroy() {
      host.remove();
    },
  };
}