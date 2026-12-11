export {};

declare global {
  interface StorageRecord {
    value: string;
  }

  interface StorageApi {
    get(key: string): Promise<StorageRecord | null>;
    set(key: string, value: string): Promise<void>;
    delete(key: string): Promise<void>;
  }

  interface Window {
    storage?: StorageApi;
  }
}
