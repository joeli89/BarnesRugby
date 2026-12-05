import { USE_SUPABASE } from './config';
import { localRepo } from './db.local';
import { remoteRepo } from './db.remote';
import type { Repo } from './db.types';

export const repo: Repo = USE_SUPABASE ? remoteRepo : localRepo;
export type { Repo };
