import { getPref, setPref } from './db.local';

/** The name this phone signs notes with. Device-local, never synced. */
export async function getCoachName(): Promise<string> {
  return (await getPref('coachName')) ?? '';
}

export async function setCoachName(name: string): Promise<void> {
  await setPref('coachName', name.trim());
}
