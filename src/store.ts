import { useSyncExternalStore } from 'react';

import { repo } from './db';
import { seedIfEmpty } from './seed';
import type { Drill, Session } from './types';

export interface DataSnapshot {
  ready: boolean;
  error: string | null;
  drills: Drill[];
  sessions: Session[];
}

let snapshot: DataSnapshot = { ready: false, error: null, drills: [], sessions: [] };
const listeners = new Set<() => void>();

function publish(next: Partial<DataSnapshot>) {
  snapshot = { ...snapshot, ...next };
  listeners.forEach((listener) => listener());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function useData(): DataSnapshot {
  return useSyncExternalStore(subscribe, () => snapshot);
}

async function refresh() {
  const [drills, sessions] = await Promise.all([repo.listDrills(), repo.listSessions()]);
  publish({ drills, sessions, ready: true, error: null });
}

let started = false;

export async function bootstrap() {
  if (started) return;
  started = true;
  try {
    await repo.init();
    await seedIfEmpty(repo);
    await refresh();
  } catch (error) {
    started = false;
    publish({ ready: true, error: error instanceof Error ? error.message : String(error) });
  }
}

export async function saveDrill(drill: Drill) {
  await repo.saveDrill({ ...drill, updatedAt: Date.now() });
  await refresh();
}

export async function deleteDrill(id: string) {
  await repo.deleteDrill(id);
  await refresh();
}

export async function saveSession(session: Session) {
  await repo.saveSession(session);
  await refresh();
}

export async function deleteSession(id: string) {
  await repo.deleteSession(id);
  await refresh();
}
