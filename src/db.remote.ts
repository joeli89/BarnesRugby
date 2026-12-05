import { SUPABASE_ANON_KEY, SUPABASE_URL } from './config';
import type { Repo } from './db.types';
import { EMPTY_LAYOUT, type Block, type Drill, type Layout, type Note, type Session } from './types';

/**
 * Supabase over plain fetch, so there is no SDK to install and nothing to
 * configure beyond a URL and an anon key. Run schema.sql in the SQL editor
 * first, then flip USE_SUPABASE in config.ts.
 */

function headers(extra: Record<string, string> = {}) {
  return {
    apikey: SUPABASE_ANON_KEY,
    Authorization: `Bearer ${SUPABASE_ANON_KEY}`,
    'Content-Type': 'application/json',
    ...extra,
  };
}

async function rest<T>(path: string, init?: RequestInit): Promise<T> {
  if (!SUPABASE_URL || !SUPABASE_ANON_KEY) {
    throw new Error('Set SUPABASE_URL and SUPABASE_ANON_KEY in src/config.ts');
  }
  const response = await fetch(`${SUPABASE_URL}/rest/v1/${path}`, {
    ...init,
    headers: headers(init?.headers as Record<string, string>),
  });
  if (!response.ok) {
    throw new Error(`Supabase ${response.status}: ${await response.text()}`);
  }
  if (response.status === 204) return undefined as T;
  const text = await response.text();
  return (text ? JSON.parse(text) : undefined) as T;
}

const UPSERT = { Prefer: 'resolution=merge-duplicates,return=minimal' };

interface DrillRow {
  id: string;
  kind: string | null;
  name: string;
  youtube_url: string | null;
  description: string;
  layout: Layout | null;
  created_at: number;
  updated_at: number;
}

interface SessionRow {
  id: string;
  date: string;
  start: number;
  note: string | null;
  blocks: Block[] | null;
  notes: Note[] | null;
}

export const remoteRepo: Repo = {
  async init() {
    /* Tables are created by schema.sql, not by the app. */
  },

  async listDrills() {
    const rows = await rest<DrillRow[]>('drills?select=*&order=name.asc');
    return rows.map((row) => ({
      id: row.id,
      kind: row.kind === 'move' ? ('move' as const) : ('drill' as const),
      name: row.name,
      youtubeUrl: row.youtube_url,
      description: row.description ?? '',
      layout: row.layout ?? EMPTY_LAYOUT,
      createdAt: row.created_at,
      updatedAt: row.updated_at,
    }));
  },

  async saveDrill(drill: Drill) {
    await rest('drills', {
      method: 'POST',
      headers: UPSERT,
      body: JSON.stringify({
        id: drill.id,
        kind: drill.kind,
        name: drill.name,
        youtube_url: drill.youtubeUrl,
        description: drill.description,
        layout: drill.layout,
        created_at: drill.createdAt,
        updated_at: drill.updatedAt,
      }),
    });
  },

  async deleteDrill(id: string) {
    await rest(`drills?id=eq.${id}`, { method: 'DELETE' });
  },

  async listSessions() {
    const rows = await rest<SessionRow[]>('training?select=*&order=date.asc,start.asc');
    return rows.map((row) => ({
      id: row.id,
      date: row.date,
      start: row.start,
      note: row.note,
      blocks: row.blocks ?? [],
      notes: row.notes ?? [],
    }));
  },

  async saveSession(session: Session) {
    await rest('training', {
      method: 'POST',
      headers: UPSERT,
      body: JSON.stringify({
        id: session.id,
        date: session.date,
        start: session.start,
        note: session.note,
        blocks: session.blocks,
        notes: session.notes,
      }),
    });
  },

  async deleteSession(id: string) {
    await rest(`training?id=eq.${id}`, { method: 'DELETE' });
  },
};
