import type { Drill, Session } from './types';

export interface Repo {
  init(): Promise<void>;
  listDrills(): Promise<Drill[]>;
  saveDrill(drill: Drill): Promise<void>;
  deleteDrill(id: string): Promise<void>;
  listSessions(): Promise<Session[]>;
  saveSession(session: Session): Promise<void>;
  deleteSession(id: string): Promise<void>;
}
