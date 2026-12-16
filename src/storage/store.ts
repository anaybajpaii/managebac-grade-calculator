export interface KeyValueStore {
  get(key: string): Promise<unknown>;
  set(key: string, value: unknown): Promise<void>;
  remove(key: string): Promise<void>;
  list(prefix: string): Promise<Record<string, unknown>>;
}

export function createChromeStore(area: chrome.storage.StorageArea = chrome.storage.local): KeyValueStore {
  return {
    async get(key) {
      const result = await area.get(key);
      return result[key];
    },
    async set(key, value) {
      await area.set({ [key]: value });
    },
    async remove(key) {
      await area.remove(key);
    },
    async list(prefix) {
      const all = await area.get(null);
      const result: Record<string, unknown> = {};
      for (const [key, value] of Object.entries(all)) {
        if (key.startsWith(prefix)) result[key] = value;
      }
      return result;
    },
  };
}

export function createMemoryStore(): KeyValueStore {
  const data = new Map<string, unknown>();
  return {
    async get(key) {
      return data.has(key) ? structuredClone(data.get(key)) : undefined;
    },
    async set(key, value) {
      data.set(key, structuredClone(value));
    },
    async remove(key) {
      data.delete(key);
    },
    async list(prefix) {
      const result: Record<string, unknown> = {};
      for (const [key, value] of data) {
        if (key.startsWith(prefix)) result[key] = structuredClone(value);
      }
      return result;
    },
  };
}
