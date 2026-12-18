import { STORAGE_KEY } from "@/lib/model/constants";
import { parseWorkspace } from "@/lib/model/schema";
import type { Workspace } from "@/lib/model/types";
import type { WorkspaceRepository } from "./types";

/** Stores the raw workspace JSON under the prototype's key, so prototype data loads unchanged. */
export class LocalStorageRepository implements WorkspaceRepository {
  constructor(private key: string = STORAGE_KEY) {}

  private get store(): Storage | null {
    try {
      return typeof window === "undefined" ? null : window.localStorage;
    } catch {
      return null;
    }
  }

  available(): boolean {
    const s = this.store;
    if (!s) return false;
    try {
      s.setItem(this.key + "-probe", "1");
      s.removeItem(this.key + "-probe");
      return true;
    } catch {
      return false;
    }
  }

  load(): Workspace | null {
    try {
      const raw = this.store?.getItem(this.key);
      return raw ? parseWorkspace(JSON.parse(raw)) : null;
    } catch {
      return null;
    }
  }

  save(ws: Workspace): void {
    try {
      this.store?.setItem(this.key, JSON.stringify(ws));
    } catch {
      /* quota or private mode: surfaced via available() */
    }
  }

  clear(): void {
    try {
      this.store?.removeItem(this.key);
    } catch {
      /* ignore */
    }
  }

  subscribe(cb: (ws: Workspace | null) => void): () => void {
    if (typeof window === "undefined") return () => {};
    const h = (e: StorageEvent) => {
      if (e.key !== this.key) return;
      try {
        cb(e.newValue ? parseWorkspace(JSON.parse(e.newValue)) : null);
      } catch {
        cb(null);
      }
    };
    window.addEventListener("storage", h);
    return () => window.removeEventListener("storage", h);
  }
}

export const repository: WorkspaceRepository = new LocalStorageRepository();
