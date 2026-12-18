import type { Workspace } from "@/lib/model/types";

/**
 * All workspace reads and writes go through this interface.
 * Only LocalStorageRepository exists today; a Supabase/Postgres
 * implementation can be dropped in without touching the UI or calc layers.
 */
export interface WorkspaceRepository {
  /** Load and validate the saved workspace. null when nothing usable is saved. */
  load(): Workspace | null;
  save(ws: Workspace): void;
  clear(): void;
  /** Notified when the workspace changes elsewhere (e.g. another tab). Returns an unsubscribe function. */
  subscribe(cb: (ws: Workspace | null) => void): () => void;
  /** Whether data can actually be persisted. */
  available(): boolean;
}
