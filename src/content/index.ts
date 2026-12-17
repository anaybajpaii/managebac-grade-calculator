import { FEEDBACK_URL } from "../config";
import { sendFeedback } from "../feedback";
import boundariesRaw from "../../data/boundaries-m26.json";
import type { BoundariesFile } from "../engine/types";
import { scrapeClassInfo, scrapeTasks, scrapeWeights } from "../page/scrape";
import { INTRO_KEY, isIntroSeen, markIntroSeen } from "../hub/intro";
import { classIdFromUrl } from "../storage/class-id";
import { loadGlobal, saveGlobal } from "../storage/global";
import { loadSettings, resetSettings, saveSettings } from "../storage/settings";
import { saveSnapshot, snapshotFromView } from "../storage/snapshots";
import { createChromeStore } from "../storage/store";
import type { EditorSave } from "../ui/editor-form";
import type { FeedbackPayload } from "../ui/feedback-panel";
import { mountHubNotice, type HubNotice } from "../ui/hub-notice";
import { mountOverlay, type Overlay } from "../ui/overlay";
import { buildView } from "../ui/view-model";

const TAG = "[Grade Calculator for ManageBac]";
const DOCUMENT_EVENTS = ["turbo:load", "turbo:render", "turbolinks:load"];
const WINDOW_EVENTS = ["popstate", "pageshow"];

const boundaries = boundariesRaw as unknown as BoundariesFile;
const store = createChromeStore();
let overlay: Overlay | null = null;
let notice: HubNotice | null = null;
let noticeChecked = false;
let timer: number | undefined;

function currentClassId(): string | null {
  return classIdFromUrl(location.href);
}

function onFeedback(payload: FeedbackPayload): Promise<void> {
  let version = "unknown";
  try {
    version = chrome.runtime.getManifest().version;
  } catch {
    version = "unknown";
  }
  return sendFeedback(FEEDBACK_URL, version, payload);
}

async function onSave(change: EditorSave): Promise<void> {
  const classId = currentClassId();
  if (!classId) return;
  await saveSettings(store, classId, {
    version: 1,
    weightings: change.weightings,
    method: change.method,
    weightSource: change.weightSource,
    ...(change.extraWeightings.length > 0 ? { extraWeightings: change.extraWeightings } : {}),
    ...(change.subjectName ? { subjectName: change.subjectName } : {}),
    ...(change.level ? { level: change.level } : {}),
    ...(change.customStarts ? { customStarts: change.customStarts } : {}),
  });
  await saveGlobal(store, { version: 1, timezone: change.timezone, tone: change.tone, mode: change.mode });
  await refresh();
}

async function onReset(): Promise<void> {
  const classId = currentClassId();
  if (!classId) return;
  await resetSettings(store, classId);
  await refresh();
}

function extensionIsGone(): boolean {
  return !chrome.runtime?.id;
}

function shutDown(): void {
  window.clearTimeout(timer);
  observer.disconnect();
  for (const name of DOCUMENT_EVENTS) document.removeEventListener(name, schedule);
  for (const name of WINDOW_EVENTS) window.removeEventListener(name, schedule);
  overlay?.destroy();
  overlay = null;
  closeNotice();
  try {
    chrome.storage.onChanged.removeListener(onStorageChange);
  } catch {
    return;
  }
}

function closeNotice(): void {
  notice?.destroy();
  notice = null;
}

function onStorageChange(changes: Record<string, chrome.storage.StorageChange>, area: string): void {
  if (area === "local" && changes[INTRO_KEY]?.newValue === true) closeNotice();
}

async function showNoticeOnce(): Promise<void> {
  if (noticeChecked || extensionIsGone()) return;
  noticeChecked = true;
  if (await isIntroSeen(store)) return;
  const { tone, mode } = await loadGlobal(store);
  notice = mountHubNotice(document, { tone, mode }, () => {
    closeNotice();
    markIntroSeen(store).catch((error) => console.error(TAG, error));
  });
}

let fontRequested = false;

async function installFont(): Promise<void> {
  if (extensionIsGone() || fontRequested) return;
  fontRequested = true;
  const files: [string, string][] = [
    ["fonts/nunito.woff2", "normal"],
    ["fonts/nunito-italic.woff2", "italic"],
  ];
  for (const [path, style] of files) {
    try {
      const data = await (await fetch(chrome.runtime.getURL(path))).arrayBuffer();
      const face = new FontFace("Nunito", data, { style, weight: "200 1000" });
      await face.load();
      document.fonts.add(face);
    } catch (error) {
      console.error(TAG, error);
    }
  }
}

async function refresh(): Promise<void> {
  if (extensionIsGone()) {
    shutDown();
    return;
  }
  notice?.attach();
  const classId = classIdFromUrl(location.href);
  if (!classId || !location.pathname.endsWith("/core_tasks")) {
    overlay?.update(null);
    return;
  }
  const [settings, { timezone, tone, mode }] = await Promise.all([loadSettings(store, classId), loadGlobal(store)]);
  const info = scrapeClassInfo(document);
  const { tasks, ungraded } = scrapeTasks(document);
  console.debug(TAG, "scraped", { graded: tasks.length, ungraded, cards: document.querySelectorAll(".fusion-card-item").length });
  const pageWeights = scrapeWeights(document);
  const view = buildView({ tasks, ungraded, info, settings, boundaries, timezone, pageWeights, appearance: { tone, mode } });
  overlay ??= mountOverlay(document, store, FEEDBACK_URL === "https://formspree.io/f/xbggrwoy" ? { onSave, onReset } : { onSave, onReset, onFeedback });
  overlay.update(view);
  await saveSnapshot(store, snapshotFromView(view, classId, location.origin + location.pathname, Date.now()));
}

function schedule(): void {
  window.clearTimeout(timer);
  timer = window.setTimeout(() => {
    refresh().catch((error) => {
      if (extensionIsGone()) shutDown();
      else console.error(TAG, error);
    });
  }, 400);
}

installFont().catch(() => undefined);
showNoticeOnce().catch((error) => console.error(TAG, error));
chrome.storage.onChanged.addListener(onStorageChange);
const observer = new MutationObserver(schedule);
schedule();
observer.observe(document.documentElement, { childList: true, subtree: true });
for (const name of DOCUMENT_EVENTS) document.addEventListener(name, schedule);
for (const name of WINDOW_EVENTS) window.addEventListener(name, schedule);
