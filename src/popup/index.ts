import { markIntroSeen } from "../hub/intro";
import { buildHub } from "../hub/model";
import { loadGlobal } from "../storage/global";
import { loadSnapshots, snapshotKey } from "../storage/snapshots";
import { createChromeStore } from "../storage/store";
import { renderHub } from "./render";
import { POPUP_STYLES } from "./styles";

const store = createChromeStore();

async function draw(): Promise<void> {
  const [{ tone, mode }, snapshots] = await Promise.all([loadGlobal(store), loadSnapshots(store)]);
  const model = buildHub(snapshots, Date.now());
  document.body.replaceChildren(renderHub(document, model, { tone, mode }, { onRemove }));
}

async function onRemove(classId: string): Promise<void> {
  await store.remove(snapshotKey(classId));
  await draw();
}

async function start(): Promise<void> {
  const style = document.createElement("style");
  style.textContent = POPUP_STYLES;
  document.head.append(style);
  await draw();
  await markIntroSeen(store);
  try {
    await chrome.action.setBadgeText({ text: "" });
  } catch {
    return;
  }
}

start().catch((error) => console.error("[Grade Calculator for ManageBac]", error));