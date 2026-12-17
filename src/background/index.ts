import { INTRO_KEY, isIntroSeen } from "../hub/intro";
import { createChromeStore } from "../storage/store";

const BADGE_TEXT = "NEW";
const BADGE_COLOUR = "#111111";

const store = createChromeStore();

async function syncBadge(): Promise<void> {
  if (await isIntroSeen(store)) {
    await chrome.action.setBadgeText({ text: "" });
    return;
  }
  await chrome.action.setBadgeBackgroundColor({ color: BADGE_COLOUR });
  await chrome.action.setBadgeText({ text: BADGE_TEXT });
}

function run(): void {
  syncBadge().catch((error) => console.error("[Grade Calculator for ManageBac]", error));
}

chrome.runtime.onInstalled.addListener(run);
chrome.runtime.onStartup.addListener(run);
chrome.storage.onChanged.addListener((changes, area) => {
  if (area === "local" && changes[INTRO_KEY]) run();
});