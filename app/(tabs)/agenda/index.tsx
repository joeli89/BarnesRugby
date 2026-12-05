import { useHeaderHeight } from '@react-navigation/elements';
import * as Haptics from 'expo-haptics';
import { Stack, useRouter } from 'expo-router';
import { SymbolView } from 'expo-symbols';
import { useMemo, useState } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Button, Host } from '@expo/ui/swift-ui';
import { buttonStyle, controlSize } from '@expo/ui/swift-ui/modifiers';

import { Comments } from '../../../src/components/Comments';
import { Timeline } from '../../../src/components/Timeline';
import { EmptyState, PrimaryButton } from '../../../src/components/ui';
import { saveSession, useData } from '../../../src/store';
import { radius, spacing, useTheme } from '../../../src/theme';
import { fmtClock, sessionEnd, todayIso } from '../../../src/types';

/** Liquid Glass buttons exist from iOS 26; older systems get the bordered style. */
const glassButtons = Platform.OS === 'ios' && Number(Platform.Version) >= 26;

/** Tab bar allowance, plus a peek of the comments header so people know it's there. */
const TAB_BAR = 56;
const PEEK = 44;

/** "Sunday 13 Sep" — long enough to read, short enough for a header between two button groups. */
function headerDate(iso: string): string {
  return new Date(`${iso}T12:00:00`).toLocaleDateString('en-GB', {
    weekday: 'long',
    day: 'numeric',
    month: 'short',
  });
}

export default function SessionsScreen() {
  const theme = useTheme();
  const router = useRouter();
  const { sessions, drills, ready } = useData();
  const [picked, setPicked] = useState<string | null>(null);
  const headerHeight = useHeaderHeight();
  const insets = useSafeAreaInsets();
  const { height: windowHeight } = useWindowDimensions();

  const today = todayIso();

  // The session you most likely want: today's, else the next one, else the most recent.
  const defaultIndex = useMemo(() => {
    if (sessions.length === 0) return -1;
    const upcoming = sessions.findIndex((session) => session.date >= today);
    return upcoming === -1 ? sessions.length - 1 : upcoming;
  }, [sessions, today]);

  const pickedIndex = picked ? sessions.findIndex((session) => session.id === picked) : -1;
  const index = pickedIndex === -1 ? defaultIndex : pickedIndex;
  const session = index >= 0 ? sessions[index] : undefined;

  const go = (step: number) => {
    const next = sessions[index + step];
    if (!next) return;
    Haptics.selectionAsync();
    setPicked(next.id);
  };

  const relative = (() => {
    if (!session) return '';
    if (session.date === today) return 'Today';
    if (session.date > today) return index === defaultIndex ? 'Next session' : 'Upcoming';
    return 'Past session';
  })();

  const contentTop = headerHeight + spacing.lg;
  const timelineHeight = Math.max(260, windowHeight - contentTop - insets.bottom - TAB_BAR - PEEK);

  return (
    <View style={{ flex: 1, backgroundColor: theme.background }}>
      <Stack.Screen
        options={{
          headerLeft: () =>
            session ? (
              <View style={styles.headerButtons}>
                <Pressable
                  accessibilityLabel="Previous session"
                  accessibilityRole="button"
                  disabled={index <= 0}
                  hitSlop={8}
                  onPress={() => go(-1)}
                  style={({ pressed }) => [styles.chevron, { opacity: index <= 0 ? 0.3 : pressed ? 0.5 : 1 }]}>
                  <SymbolView name="chevron.left" size={18} tintColor={theme.tint} weight="semibold" />
                </Pressable>
                <Pressable
                  accessibilityLabel="Next session"
                  accessibilityRole="button"
                  disabled={index >= sessions.length - 1}
                  hitSlop={8}
                  onPress={() => go(1)}
                  style={({ pressed }) => [
                    styles.chevron,
                    { opacity: index >= sessions.length - 1 ? 0.3 : pressed ? 0.5 : 1 },
                  ]}>
                  <SymbolView name="chevron.right" size={18} tintColor={theme.tint} weight="semibold" />
                </Pressable>
              </View>
            ) : null,
          headerTitle: () =>
            session ? (
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Session date and time"
                accessibilityHint="Change the date, start time or note"
                onPress={() => router.push({ pathname: '/schedule', params: { id: session.id } })}
                style={styles.headerTitle}>
                <Text numberOfLines={1} style={[styles.navDate, { color: theme.label }]}>
                  {headerDate(session.date)}
                </Text>
                <Text
                  numberOfLines={1}
                  style={[styles.navMeta, { color: session.date === today ? theme.tint : theme.secondary }]}>
                  {relative} · {fmtClock(session.start)}–{fmtClock(sessionEnd(session))}
                </Text>
              </Pressable>
            ) : null,
          headerRight: () => (
            <View style={styles.headerButtons}>
              <Pressable
                accessibilityLabel="Plan a session"
                accessibilityRole="button"
                hitSlop={10}
                onPress={() => router.push('/schedule')}>
                <SymbolView name="plus" size={19} tintColor={theme.tint} weight="semibold" />
              </Pressable>
            </View>
          ),
        }}
      />

      {!session ? (
        <ScrollView contentContainerStyle={styles.content} contentInsetAdjustmentBehavior="automatic">
          {ready ? (
            <View style={{ gap: spacing.md }}>
              <EmptyState
                symbol="calendar"
                title="Nothing planned"
                message="Plan a Sunday: pick the drills, put them in order, and the times fall out."
              />
              <PrimaryButton
                title="Plan a session"
                symbol="calendar.badge.plus"
                onPress={() => router.push('/schedule')}
              />
            </View>
          ) : null}
        </ScrollView>
      ) : (
        <KeyboardAvoidingView
          style={styles.fill}
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
          keyboardVerticalOffset={0}>
          <ScrollView
            keyboardDismissMode="interactive"
            keyboardShouldPersistTaps="handled"
            scrollIndicatorInsets={{ top: contentTop }}
            contentContainerStyle={[styles.scroll, { paddingTop: contentTop }]}>
            <View style={[styles.timelineArea, { height: timelineHeight }]}>
              <Timeline
                session={session}
                drills={drills}
                height={timelineHeight}
                onHoldEmpty={() => router.push({ pathname: '/block', params: { sessionId: session.id } })}
                onReorder={(from, to) => {
                  const blocks = [...session.blocks];
                  const [moved] = blocks.splice(from, 1);
                  blocks.splice(to, 0, moved);
                  saveSession({ ...session, blocks });
                }}
                onResize={(blockIndex, minutes) => {
                  const blocks = session.blocks.map((block, i) =>
                    i === blockIndex ? { ...block, minutes } : block
                  );
                  saveSession({ ...session, blocks });
                }}
                onPressBlock={(block) =>
                  router.push({
                    pathname: '/drill/[id]',
                    params: { id: block.drillId, sessionId: session.id, blockId: block.id },
                  })
                }
              />
            </View>

            <View style={styles.notesRow}>
              <Host style={styles.notesHost}>
                <Button
                  label="View session notes"
                  onPress={() => router.push({ pathname: '/session-notes', params: { id: session.id } })}
                  modifiers={[buttonStyle(glassButtons ? 'glass' : 'bordered'), controlSize('large')]}
                />
              </Host>
            </View>

            <View style={styles.gap} />

            <Comments notes={session.notes} onChange={(notes) => saveSession({ ...session, notes })} />
          </ScrollView>

        </KeyboardAvoidingView>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  content: { padding: spacing.md, paddingBottom: spacing.xl * 3, gap: spacing.md },
  fill: { flex: 1 },
  scroll: { paddingBottom: spacing.xl * 4 },
  side: { paddingHorizontal: spacing.md, paddingTop: spacing.xs },

  timelineArea: { marginTop: spacing.xs, paddingLeft: spacing.sm, paddingRight: spacing.md },
  gap: { height: spacing.md },
  headerButtons: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  chevron: { width: 28, height: 32, alignItems: 'center', justifyContent: 'center' },
  headerTitle: { alignItems: 'center', justifyContent: 'center', minWidth: 150 },
  navDate: { fontSize: 16, fontWeight: '700', letterSpacing: -0.2 },
  navMeta: { fontSize: 11, fontWeight: '600', fontVariant: ['tabular-nums'], marginTop: 1 },
  notesRow: { alignItems: 'center', marginTop: spacing.md },
  notesHost: { width: 240, height: 50 },
});
