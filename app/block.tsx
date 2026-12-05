import * as Haptics from 'expo-haptics';
import { useFocusEffect, useLocalSearchParams, useRouter } from 'expo-router';
import { SymbolView } from 'expo-symbols';
import { useCallback, useMemo, useRef, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { SheetHeader } from '../src/components/SheetHeader';
import { Card, Separator } from '../src/components/ui';
import { blockDraftVersion, getBlockDraft, resetBlockDraft, setBlockDraft, type BlockDraft } from '../src/draft';
import { saveSession, useData } from '../src/store';
import { radius, spacing, useTheme } from '../src/theme';
import { blockTimes, fmtClock, sessionEnd, uid } from '../src/types';

const STEP = 5;

/**
 * Layer 2: one drill in a session — which drill, how long, who runs it.
 * The pickers (layer 3) stack on top and write back through the block draft.
 */
export default function BlockSheet() {
  const theme = useTheme();
  const router = useRouter();
  const { sessionId, blockId } = useLocalSearchParams<{ sessionId: string; blockId?: string }>();
  const { sessions, drills } = useData();

  const session = sessions.find((item) => item.id === sessionId);
  const existing = session?.blocks.find((block) => block.id === blockId);

  const [draft, setLocal] = useState<BlockDraft>(() => {
    const initial: BlockDraft = {
      drillId: existing?.drillId ?? null,
      minutes: existing?.minutes ?? 30,
      coaches: existing?.coaches ?? [],
    };
    resetBlockDraft(initial);
    return initial;
  });
  const seen = useRef(blockDraftVersion());

  // A picker above us may have changed the draft; pick it up when we come back into view.
  useFocusEffect(
    useCallback(() => {
      if (blockDraftVersion() !== seen.current) {
        seen.current = blockDraftVersion();
        setLocal(getBlockDraft());
      }
    }, [])
  );

  const update = (patch: Partial<BlockDraft>) => {
    setBlockDraft(patch);
    seen.current = blockDraftVersion();
    setLocal(getBlockDraft());
  };

  const drill = drills.find((item) => item.id === draft.drillId);

  const start = useMemo(() => {
    if (!session) return 0;
    if (existing) return blockTimes(session).find((slot) => slot.block.id === existing.id)?.start ?? 0;
    return sessionEnd(session);
  }, [session, existing]);

  const canSave = Boolean(session && draft.drillId);

  const save = async () => {
    if (!session || !draft.drillId) return;
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    const next = { drillId: draft.drillId, minutes: draft.minutes, coaches: draft.coaches };
    const blocks = existing
      ? session.blocks.map((block) => (block.id === existing.id ? { ...block, ...next } : block))
      : [...session.blocks, { id: uid(), ...next }];
    await saveSession({ ...session, blocks });
    router.back();
  };

  const remove = async () => {
    if (!session || !existing) return;
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    await saveSession({ ...session, blocks: session.blocks.filter((block) => block.id !== existing.id) });
    router.back();
  };

  const nudge = (delta: number) => {
    Haptics.selectionAsync();
    update({ minutes: Math.max(STEP, draft.minutes + delta) });
  };

  return (
    <View style={{ flex: 1, backgroundColor: theme.background }}>
      <SheetHeader
        title={existing ? 'Drill' : 'Add a drill'}
        subtitle={`${fmtClock(start)}–${fmtClock(start + draft.minutes)}`}
        left="Cancel"
        onLeft={() => router.back()}
        right={existing ? 'Save' : 'Add'}
        rightDisabled={!canSave}
        onRight={save}
      />

      <View style={styles.body}>
        <Card>
          <Pressable
            accessibilityRole="button"
            onPress={() => router.push('/pick-drill')}
            style={({ pressed }) => [styles.row, { backgroundColor: pressed ? theme.cardPressed : theme.card }]}>
            <Text style={[styles.label, { color: theme.label }]}>Drill</Text>
            <Text numberOfLines={1} style={[styles.value, { color: drill ? theme.label : theme.tint }]}>
              {drill?.name ?? 'Choose a drill'}
            </Text>
            <SymbolView name="chevron.right" size={13} tintColor={theme.tertiary} weight="semibold" />
          </Pressable>

          <Separator />

          <View style={styles.row}>
            <Text style={[styles.label, { color: theme.label }]}>Length</Text>
            <View style={[styles.stepper, { borderColor: theme.separator }]}>
              <Pressable accessibilityLabel="Five minutes shorter" hitSlop={6} onPress={() => nudge(-STEP)} style={styles.stepButton}>
                <SymbolView name="minus" size={14} tintColor={theme.tint} weight="bold" />
              </Pressable>
              <Text style={[styles.stepValue, { color: theme.label }]}>{draft.minutes} min</Text>
              <Pressable accessibilityLabel="Five minutes longer" hitSlop={6} onPress={() => nudge(STEP)} style={styles.stepButton}>
                <SymbolView name="plus" size={14} tintColor={theme.tint} weight="bold" />
              </Pressable>
            </View>
          </View>

          <Separator />

          <Pressable
            accessibilityRole="button"
            onPress={() => router.push('/pick-coaches')}
            style={({ pressed }) => [styles.row, { backgroundColor: pressed ? theme.cardPressed : theme.card }]}>
            <Text style={[styles.label, { color: theme.label }]}>Coaches</Text>
            <Text
              numberOfLines={1}
              style={[styles.value, { color: draft.coaches.length ? theme.label : theme.tertiary }]}>
              {draft.coaches.length ? draft.coaches.join(', ') : 'Anyone'}
            </Text>
            <SymbolView name="chevron.right" size={13} tintColor={theme.tertiary} weight="semibold" />
          </Pressable>
        </Card>

        {existing ? (
          <Pressable
            accessibilityRole="button"
            onPress={remove}
            style={({ pressed }) => [styles.remove, { opacity: pressed ? 0.6 : 1 }]}>
            <Text style={[styles.removeText, { color: theme.destructive }]}>Remove from session</Text>
          </Pressable>
        ) : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  body: { paddingHorizontal: spacing.md, paddingTop: spacing.xs, paddingBottom: spacing.xl, gap: spacing.md },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingHorizontal: spacing.md,
    minHeight: 54,
  },
  label: { width: 76, fontSize: 17 },
  value: { flex: 1, fontSize: 17, textAlign: 'right' },
  stepper: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-end',
    marginVertical: 8,
  },
  stepButton: { width: 40, height: 34, alignItems: 'center', justifyContent: 'center' },
  stepValue: { minWidth: 62, textAlign: 'center', fontSize: 17, fontVariant: ['tabular-nums'] },
  remove: { alignItems: 'center', paddingVertical: 12 },
  removeText: { fontSize: 16, fontWeight: '600' },
});
