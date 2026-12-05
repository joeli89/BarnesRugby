import DateTimePicker from '@react-native-community/datetimepicker';
import * as Haptics from 'expo-haptics';
import { Stack, useLocalSearchParams, useRouter } from 'expo-router';
import { useMemo, useState } from 'react';
import { Alert, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';

import { Card, PrimaryButton, SectionHeader, Separator } from '../src/components/ui';
import { deleteSession, saveSession, useData } from '../src/store';
import { radius, spacing, useTheme } from '../src/theme';
import { fmtClock, fmtDate, newSession, nextSunday, sessionEnd, toIso, type Session } from '../src/types';

function dateFrom(iso: string, minutes: number): Date {
  const d = new Date(`${iso}T00:00:00`);
  d.setMinutes(minutes);
  return d;
}

export default function ScheduleScreen() {
  const theme = useTheme();
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id?: string }>();
  const { sessions } = useData();

  const existing = sessions.find((item) => item.id === id);
  const [draft, setDraft] = useState<Session>(() => existing ?? newSession(nextSunday()));

  // The feedback loop: whatever was written after the most recent session before this one.
  const lastTime = useMemo(() => {
    const before = sessions
      .filter((item) => item.id !== draft.id && item.date < draft.date && item.notes.length > 0)
      .sort((a, b) => b.date.localeCompare(a.date));
    return before[0];
  }, [sessions, draft.id, draft.date]);

  const update = (patch: Partial<Session>) => setDraft((current) => ({ ...current, ...patch }));

  const canSave = true;

  const save = async () => {
    if (!canSave) return;
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    await saveSession({ ...draft, note: draft.note?.trim() ? draft.note.trim() : null });
    router.back();
  };

  const confirmDelete = () => {
    if (!existing) return;
    Alert.alert('Delete this session?', 'The drills stay in the database; the comments go.', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          await deleteSession(existing.id);
          router.back();
        },
      },
    ]);
  };

  return (
    <View style={{ flex: 1, backgroundColor: theme.background }}>
      <Stack.Screen
        options={{
          title: existing ? 'Session' : 'New session',
          headerLeft: () => (
            <Pressable accessibilityRole="button" hitSlop={12} onPress={() => router.back()}>
              <Text style={{ color: theme.tint, fontSize: 17 }}>Cancel</Text>
            </Pressable>
          ),
          headerRight: () => (
            <Pressable accessibilityRole="button" hitSlop={12} disabled={!canSave} onPress={save}>
              <Text
                style={{ color: canSave ? theme.tint : theme.tertiary, fontSize: 17, fontWeight: '600' }}>
                Save
              </Text>
            </Pressable>
          ),
        }}
      />

      <ScrollView
        contentContainerStyle={styles.content}
        contentInsetAdjustmentBehavior="automatic"
        keyboardDismissMode="interactive">
        {lastTime ? (
          <View>
            <SectionHeader>{`Last time · ${fmtDate(lastTime.date, 'short')}`}</SectionHeader>
            <View style={[styles.lastTime, { backgroundColor: theme.tintSoft }]}>
              {lastTime.notes.map((note) => (
                <View key={note.id} style={styles.lastNote}>
                  <Text style={[styles.lastAuthor, { color: theme.tint }]}>{note.author}</Text>
                  <Text style={[styles.lastText, { color: theme.label }]}>{note.text}</Text>
                </View>
              ))}
            </View>
          </View>
        ) : null}

        <View>
          <SectionHeader>When</SectionHeader>
          <Card>
            <View style={styles.pickerRow}>
              <Text style={[styles.pickerLabel, { color: theme.label }]}>Date</Text>
              <DateTimePicker
                value={dateFrom(draft.date, 12 * 60)}
                mode="date"
                display="compact"
                themeVariant={theme.dark ? 'dark' : 'light'}
                accentColor={theme.tint}
                onChange={(_, next) => next && update({ date: toIso(next) })}
              />
            </View>
            <Separator />
            <View style={styles.pickerRow}>
              <Text style={[styles.pickerLabel, { color: theme.label }]}>Starts</Text>
              <DateTimePicker
                value={dateFrom(draft.date, draft.start)}
                mode="time"
                display="compact"
                minuteInterval={5}
                themeVariant={theme.dark ? 'dark' : 'light'}
                accentColor={theme.tint}
                onChange={(_, next) => next && update({ start: next.getHours() * 60 + next.getMinutes() })}
              />
            </View>
            <Separator />
            <View style={styles.pickerRow}>
              <Text style={[styles.pickerLabel, { color: theme.label }]}>Ends</Text>
              <Text style={[styles.derived, { color: theme.secondary }]}>
                {draft.blocks.length > 0 ? fmtClock(sessionEnd(draft)) : 'Add drills on the calendar'}
              </Text>
            </View>
          </Card>
        </View>

        <View>
          <SectionHeader>Note for the other coaches</SectionHeader>
          <Card>
            <TextInput
              value={draft.note ?? ''}
              onChangeText={(text) => update({ note: text })}
              placeholder="Optional — e.g. Dave on grid B"
              placeholderTextColor={theme.tertiary}
              style={[styles.input, { color: theme.label }]}
            />
          </Card>
        </View>

        {existing ? (
          <PrimaryButton title="Delete session" tone="destructive" onPress={confirmDelete} />
        ) : null}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  content: { padding: spacing.md, paddingBottom: spacing.xl * 2, gap: spacing.lg },
  pickerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.md,
    paddingVertical: 8,
    minHeight: 48,
  },
  pickerLabel: { fontSize: 17 },
  derived: { fontSize: 17, fontVariant: ['tabular-nums'], paddingRight: 4 },
  block: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingHorizontal: spacing.md,
    paddingVertical: 10,
    minHeight: 60,
  },
  blockTime: { width: 46, fontSize: 13, fontWeight: '600', lineHeight: 17, fontVariant: ['tabular-nums'] },
  blockName: { flex: 1, fontSize: 16, fontWeight: '600' },
  stepper: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: StyleSheet.hairlineWidth,
    borderRadius: radius.pill,
    overflow: 'hidden',
  },
  stepButton: { width: 34, height: 32, alignItems: 'center', justifyContent: 'center' },
  stepValue: { minWidth: 36, textAlign: 'center', fontSize: 14, fontWeight: '600', fontVariant: ['tabular-nums'] },
  input: { fontSize: 17, paddingHorizontal: spacing.md, paddingVertical: 14 },
  lastTime: { borderRadius: radius.card, padding: spacing.md, gap: spacing.sm },
  lastNote: { gap: 2 },
  lastAuthor: { fontSize: 13, fontWeight: '700' },
  lastText: { fontSize: 15, lineHeight: 21 },
});
