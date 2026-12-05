/**
 * Storage switch.
 *
 * false -> everything lives in a local SQLite file on this phone.
 * true  -> everything lives in one shared Supabase table that every coach reads
 *          and writes. No auth: the anon key is the only credential, so keep
 *          row level security permissive and the data non-sensitive.
 *
 * Nothing else in the app knows which one is in use.
 */
export const USE_SUPABASE = false;

export const SUPABASE_URL = '';
export const SUPABASE_ANON_KEY = '';
