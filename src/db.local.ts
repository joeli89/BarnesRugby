import * as SQLite from 'expo-sqlite';

import type { Repo } from './db.types';
import {
  DEFAULT_LENGTH,
  DEFAULT_START,
  EMPTY_LAYOUT,
  uid,
  type Block,
  type Drill,
  type Layout,
  type Note,
  type Session,
} from './types';

const db = SQLite.openDatabaseSync('barnes-u12s.db');

interface DrillRow {
  id: string;
  kind: string;
  name: string;
  youtube_url: string | null;
  description: string;
  layout: string;
  created_at: number;
  updated_at: number;
}

interface SessionRow {
  id: string;
  date: string;
  start: number;
  note: string | null;
  blocks: string;
  notes: string;
}

function parseJson<T>(raw: string, fallback: T): T {
  try {
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function parseLayout(raw: string): Layout {
  const parsed = parseJson<Partial<Layout>>(raw, {});
  return {
    markers: Array.isArray(parsed.markers) ? parsed.markers : [],
    strokes: Array.isArray(parsed.strokes) ? parsed.strokes : [],
  };
}

function toDrill(row: DrillRow): Drill {
  return {
    id: row.id,
    kind: row.kind === 'move' ? 'move' : 'drill',
    name: row.name,
    youtubeUrl: row.youtube_url,
    description: row.description,
    layout: parseLayout(row.layout),
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

function toSession(row: SessionRow): Session {
  const blocks = parseJson<Block[]>(row.blocks, []);
  const notes = parseJson<Note[]>(row.notes ?? '[]', []);
  return {
    id: row.id,
    date: row.date,
    start: row.start,
    note: row.note,
    blocks: Array.isArray(blocks) ? blocks : [],
    notes: Array.isArray(notes) ? notes : [],
  };
}

async function hasTable(name: string): Promise<boolean> {
  const row = await db.getFirstAsync<{ n: number }>(
    "SELECT COUNT(*) AS n FROM sqlite_master WHERE type = 'table' AND name = ?",
    name
  );
  return (row?.n ?? 0) > 0;
}

export const localRepo: Repo = {
  async init() {
    await db.execAsync('PRAGMA journal_mode = WAL;');

    // v1 stored drills in a table called `sessions` and one-drill-per-date bookings in
    // `scheduled`. v2 renames drills, and turns bookings into real training sessions.
    if ((await hasTable('sessions')) && !(await hasTable('drills'))) {
      await db.execAsync('ALTER TABLE sessions RENAME TO drills;');
    }

    await db.execAsync(`
      CREATE TABLE IF NOT EXISTS drills (
        id TEXT PRIMARY KEY NOT NULL,
        kind TEXT NOT NULL DEFAULT 'drill',
        name TEXT NOT NULL,
        youtube_url TEXT,
        description TEXT NOT NULL DEFAULT '',
        layout TEXT NOT NULL DEFAULT '{"markers":[],"strokes":[]}',
        created_at INTEGER NOT NULL,
        updated_at INTEGER NOT NULL
      );
      CREATE TABLE IF NOT EXISTS training (
        id TEXT PRIMARY KEY NOT NULL,
        date TEXT NOT NULL,
        start INTEGER NOT NULL,
        note TEXT,
        blocks TEXT NOT NULL DEFAULT '[]',
        notes TEXT NOT NULL DEFAULT '[]'
      );
      CREATE INDEX IF NOT EXISTS training_date ON training (date);
      CREATE TABLE IF NOT EXISTS prefs (
        key TEXT PRIMARY KEY NOT NULL,
        value TEXT NOT NULL
      );
    `);

    const trainingColumns = await db.getAllAsync<{ name: string }>('PRAGMA table_info(training)');
    if (!trainingColumns.some((column) => column.name === 'notes')) {
      await db.execAsync("ALTER TABLE training ADD COLUMN notes TEXT NOT NULL DEFAULT '[]'");
    }

    const columns = await db.getAllAsync<{ name: string }>('PRAGMA table_info(drills)');
    if (!columns.some((column) => column.name === 'kind')) {
      await db.execAsync("ALTER TABLE drills ADD COLUMN kind TEXT NOT NULL DEFAULT 'drill'");
    }
    await db.runAsync("UPDATE drills SET kind = 'drill' WHERE kind = 'session'");

    if (await hasTable('scheduled')) {
      const old = await db.getAllAsync<{ session_id: string; date: string; note: string | null }>(
        'SELECT session_id, date, note FROM scheduled ORDER BY date ASC'
      );
      const byDate = new Map<string, Session>();
      for (const row of old) {
        const session =
          byDate.get(row.date) ??
          { id: uid(), date: row.date, start: DEFAULT_START, note: row.note, blocks: [], notes: [] };
        session.blocks.push({ id: uid(), drillId: row.session_id, minutes: 0 });
        byDate.set(row.date, session);
      }
      for (const session of byDate.values()) {
        const each = Math.max(5, Math.round(DEFAULT_LENGTH / session.blocks.length / 5) * 5);
        session.blocks = session.blocks.map((block) => ({ ...block, minutes: each }));
        await localRepo.saveSession(session);
      }
      await db.execAsync('DROP TABLE scheduled;');
    }
  },

  async listDrills() {
    const rows = await db.getAllAsync<DrillRow>('SELECT * FROM drills ORDER BY name COLLATE NOCASE ASC');
    return rows.map(toDrill);
  },

  async saveDrill(drill) {
    await db.runAsync(
      `INSERT INTO drills (id, kind, name, youtube_url, description, layout, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)
       ON CONFLICT(id) DO UPDATE SET
         kind = excluded.kind,
         name = excluded.name,
         youtube_url = excluded.youtube_url,
         description = excluded.description,
         layout = excluded.layout,
         updated_at = excluded.updated_at`,
      drill.id,
      drill.kind,
      drill.name,
      drill.youtubeUrl,
      drill.description,
      JSON.stringify(drill.layout),
      drill.createdAt,
      drill.updatedAt
    );
  },

  async deleteDrill(id) {
    await db.runAsync('DELETE FROM drills WHERE id = ?', id);
  },

  async listSessions() {
    const rows = await db.getAllAsync<SessionRow>('SELECT * FROM training ORDER BY date ASC, start ASC');
    return rows.map(toSession);
  },

  async saveSession(session) {
    await db.runAsync(
      `INSERT INTO training (id, date, start, note, blocks, notes)
       VALUES (?, ?, ?, ?, ?, ?)
       ON CONFLICT(id) DO UPDATE SET
         date = excluded.date,
         start = excluded.start,
         note = excluded.note,
         blocks = excluded.blocks,
         notes = excluded.notes`,
      session.id,
      session.date,
      session.start,
      session.note,
      JSON.stringify(session.blocks),
      JSON.stringify(session.notes)
    );
  },

  async deleteSession(id) {
    await db.runAsync('DELETE FROM training WHERE id = ?', id);
  },
};

/* ---------- device-local preferences (never synced) ---------- */

export async function getPref(key: string): Promise<string | null> {
  const row = await db.getFirstAsync<{ value: string }>('SELECT value FROM prefs WHERE key = ?', key);
  return row?.value ?? null;
}

export async function setPref(key: string, value: string): Promise<void> {
  await db.runAsync(
    'INSERT INTO prefs (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value',
    key,
    value
  );
}
