import { describe, expect, it } from "vitest";
import { createMemoryStore } from "../storage/store";
import { INTRO_KEY, isIntroSeen, markIntroSeen } from "./intro";

describe("hub intro flag", () => {
  it("starts unseen", async () => {
    expect(await isIntroSeen(createMemoryStore())).toBe(false);
  });

  it("remembers once it has been seen", async () => {
    const store = createMemoryStore();
    await markIntroSeen(store);
    expect(await isIntroSeen(store)).toBe(true);
  });

  it("only trusts an exact true", async () => {
    const store = createMemoryStore();
    await store.set(INTRO_KEY, "yes");
    expect(await isIntroSeen(store)).toBe(false);
  });
});