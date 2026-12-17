import type { KeyValueStore } from "../storage/store";

export const INTRO_KEY = "hub-intro-seen";

export async function isIntroSeen(store: KeyValueStore): Promise<boolean> {
  return (await store.get(INTRO_KEY)) === true;
}

export async function markIntroSeen(store: KeyValueStore): Promise<void> {
  await store.set(INTRO_KEY, true);
}