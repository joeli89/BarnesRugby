import { EMPTY_LAYOUT, type Layout } from './types';

/**
 * A one-slot handoff between the session editor and the full screen pitch
 * editor. Layouts are too big to shove through route params, and this app has
 * exactly one editor open at a time.
 */
let draft: Layout = EMPTY_LAYOUT;
let version = 0;

export function setDraft(layout: Layout) {
  draft = layout;
  version += 1;
}

export function getDraft(): Layout {
  return draft;
}

export function draftVersion(): number {
  return version;
}

/* ---------- block draft: shared by the Add-drill sheet and the pickers stacked on it ---------- */

export interface BlockDraft {
  drillId: string | null;
  minutes: number;
  coaches: string[];
}

let blockDraft: BlockDraft = { drillId: null, minutes: 30, coaches: [] };
let blockVersion = 0;

export function setBlockDraft(patch: Partial<BlockDraft>) {
  blockDraft = { ...blockDraft, ...patch };
  blockVersion += 1;
}

export function resetBlockDraft(next: BlockDraft) {
  blockDraft = next;
  blockVersion += 1;
}

export function getBlockDraft(): BlockDraft {
  return blockDraft;
}

export function blockDraftVersion(): number {
  return blockVersion;
}
