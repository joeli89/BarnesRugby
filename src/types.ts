export type MarkerKind = 'attack' | 'defence' | 'cone' | 'ball';

export interface Marker {
  id: string;
  kind: MarkerKind;
  /** 0..1 of canvas width */
  x: number;
  /** 0..1 of canvas height */
  y: number;
}

export type StrokeKind = 'run' | 'pass';

export interface Stroke {
  id: string;
  /** flattened, normalised: [x0, y0, x1, y1, ...] */
  points: number[];
  /** run = solid line, pass = dashed line. Both get an arrow head. */
  kind: StrokeKind;
}

export interface Layout {
  markers: Marker[];
  strokes: Stroke[];
}

export const EMPTY_LAYOUT: Layout = { markers: [], strokes: [] };

/** A drill is something you run at training. A move is something the boys run in a game. */
export type DrillKind = 'drill' | 'move';

export interface Drill {
  id: string;
  kind: DrillKind;
  name: string;
  youtubeUrl: string | null;
  description: string;
  layout: Layout;
  createdAt: number;
  updatedAt: number;
}

/** One drill inside a training session. Times are derived from order + duration. */
export interface Block {
  id: string;
  drillId: string;
  minutes: number;
  /** who is running this one — free-text names, no accounts */
  coaches?: string[];
}

/** What a coach saw at training. Written after the session, read before the next one. */
export interface Note {
  id: string;
  author: string;
  text: string;
  createdAt: number;
}

/** A training day: a date, a start time, and the drills in the order they run. */
export interface Session {
  id: string;
  /** YYYY-MM-DD */
  date: string;
  /** minutes from midnight, e.g. 540 = 09:00 */
  start: number;
  /** a heads-up written before the session, e.g. who is on which grid */
  note: string | null;
  blocks: Block[];
  /** observations written afterwards */
  notes: Note[];
}

export const DEFAULT_START = 9 * 60;
export const DEFAULT_LENGTH = 2 * 60;

export function uid(): string {
  return Math.random().toString(36).slice(2, 10) + Date.now().toString(36);
}

export function newDrill(kind: DrillKind = 'drill'): Drill {
  const now = Date.now();
  return {
    id: uid(),
    kind,
    name: '',
    youtubeUrl: null,
    description: '',
    layout: EMPTY_LAYOUT,
    createdAt: now,
    updatedAt: now,
  };
}

export function newSession(date: string): Session {
  return { id: uid(), date, start: DEFAULT_START, note: null, blocks: [], notes: [] };
}

/** Pulls the 11-char video id out of any common YouTube URL shape. */
export function youtubeId(url: string | null | undefined): string | null {
  if (!url) return null;
  const m = url.match(/(?:youtu\.be\/|v=|shorts\/|embed\/|live\/)([A-Za-z0-9_-]{11})/);
  return m ? m[1] : null;
}

/* ---------- time helpers ---------- */

export function todayIso(): string {
  const d = new Date();
  const offset = d.getTimezoneOffset() * 60000;
  return new Date(d.getTime() - offset).toISOString().slice(0, 10);
}

export function toIso(date: Date): string {
  const offset = date.getTimezoneOffset() * 60000;
  return new Date(date.getTime() - offset).toISOString().slice(0, 10);
}

/** Next Sunday on or after today. */
export function nextSunday(from = new Date()): string {
  const d = new Date(from);
  d.setDate(d.getDate() + ((7 - d.getDay()) % 7));
  return toIso(d);
}

export function fmtClock(minutes: number): string {
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

export function sessionEnd(session: Session): number {
  return session.start + session.blocks.reduce((sum, block) => sum + block.minutes, 0);
}

/** Absolute start/end for every block, in order. */
export function blockTimes(session: Session): { block: Block; start: number; end: number }[] {
  let cursor = session.start;
  return session.blocks.map((block) => {
    const start = cursor;
    cursor += block.minutes;
    return { block, start, end: cursor };
  });
}

export function fmtDate(iso: string, style: 'long' | 'short' = 'long'): string {
  const date = new Date(`${iso}T12:00:00`);
  return date.toLocaleDateString(
    'en-GB',
    style === 'long'
      ? { weekday: 'long', day: 'numeric', month: 'long' }
      : { weekday: 'short', day: 'numeric', month: 'short' }
  );
}
