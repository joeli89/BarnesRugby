import * as Haptics from 'expo-haptics';
import { Stack, useLocalSearchParams, useRouter } from 'expo-router';
import { SymbolView } from 'expo-symbols';
import { Alert, Image, Linking, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { PitchView } from '../../src/components/Pitch';
import { Card, PrimaryButton } from '../../src/components/ui';
import { deleteDrill, useData } from '../../src/store';
import { radius, spacing, useTheme } from '../../src/theme';
import { blockTimes, fmtClock, fmtDate, youtubeId } from '../../src/types';

function Description({ text }: { text: string }) {
  const theme = useTheme();
  const lines = text.split('\n');

  return (
    <View style={styles.description}>
      {lines.map((raw, index) => {
        const line = raw.trim();
        if (!line) return <View key={index} style={{ height: spacing.sm }} />;

        const isHeading = line === line.toUpperCase() && line.length < 40 && /[A-Z]/.test(line);
        if (isHeading) {
          return (
            <Text key={index} style={[styles.heading, { color: theme.tint }]}>
              {line}
            </Text>
          );
        }
        if (line.startsWith('•')) {
          return (
            <View key={index} style={styles.bullet}>
              <Text style={[styles.bulletDot, { color: theme.tertiary }]}>•</Text>
              <Text style={[styles.body, { color: theme.label, flex: 1 }]}>
                {line.replace(/^•\s*/, '')}
              </Text>
            </View>
          );
        }
        return (
          <Text key={index} style={[styles.body, { color: theme.label }]}>
            {line}
          </Text>
        );
      })}
    </View>
  );
}

export default function DrillScreen() {
  const theme = useTheme();
  const router = useRouter();
  const { id, sessionId, blockId } = useLocalSearchParams<{
    id: string;
    sessionId?: string;
    blockId?: string;
  }>();
  const { drills, sessions } = useData();

  const drill = drills.find((item) => item.id === id);
  const session = sessions.find((item) => item.id === sessionId);
  const slot = session ? blockTimes(session).find((item) => item.block.id === blockId) : undefined;
  const videoId = youtubeId(drill?.youtubeUrl);

  if (!drill) {
    return (
      <View style={[styles.missing, { backgroundColor: theme.background }]}>
        <Text style={{ color: theme.secondary }}>This has been deleted.</Text>
      </View>
    );
  }

  const isMove = drill.kind === 'move';

  const confirmDelete = () => {
    Alert.alert(isMove ? 'Delete move?' : 'Delete drill?', `"${drill.name}" will be removed.`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
          await deleteDrill(drill.id);
          router.back();
        },
      },
    ]);
  };

  return (
    <ScrollView
      style={{ backgroundColor: theme.background }}
      contentContainerStyle={styles.content}
      contentInsetAdjustmentBehavior="automatic">
      <Stack.Screen
        options={{
          title: drill.name,
          headerBackButtonDisplayMode: 'minimal',
          headerRight: () => (
            <Pressable
              accessibilityRole="button"
              hitSlop={12}
              onPress={() => router.push({ pathname: '/edit', params: { id: drill.id } })}>
              <Text style={{ color: theme.tint, fontSize: 17 }}>Edit</Text>
            </Pressable>
          ),
        }}
      />

      {session && slot ? (
        <Pressable
          accessibilityRole="button"
          accessibilityHint="Change the minutes, swap the drill, or remove it from the session"
          onPress={() =>
            router.push({ pathname: '/block', params: { sessionId: session.id, blockId: slot.block.id } })
          }
          style={({ pressed }) => [
            styles.datePill,
            { backgroundColor: theme.tintSoft, opacity: pressed ? 0.7 : 1 },
          ]}>
          <SymbolView name="clock" size={14} tintColor={theme.tint} weight="semibold" />
          <Text style={[styles.dateText, { color: theme.tint }]}>
            {fmtDate(session.date, 'short')} · {fmtClock(slot.start)}–{fmtClock(slot.end)}
            {slot.block.coaches?.length ? ` · ${slot.block.coaches.join(', ')}` : ''}
          </Text>
          <SymbolView name="chevron.right" size={11} tintColor={theme.tint} weight="bold" />
        </Pressable>
      ) : null}

      <Text style={[styles.title, { color: theme.label }]}>{drill.name}</Text>

      <PitchView layout={drill.layout} />

      {videoId ? (
        <Pressable
          accessibilityRole="link"
          onPress={() => Linking.openURL(drill.youtubeUrl!)}
          style={({ pressed }) => [styles.video, { opacity: pressed ? 0.8 : 1 }]}>
          <Image
            source={{ uri: `https://img.youtube.com/vi/${videoId}/hqdefault.jpg` }}
            style={styles.thumb}
            resizeMode="cover"
          />
          <View style={styles.playOverlay}>
            <SymbolView name="play.circle.fill" size={54} tintColor="#FFFFFF" />
          </View>
        </Pressable>
      ) : null}

      {drill.description.trim() ? (
        <Card style={{ padding: spacing.md }}>
          <Description text={drill.description} />
        </Card>
      ) : null}

      <View style={styles.actions}>
        <PrimaryButton
          title={isMove ? 'Delete move' : 'Delete drill'}
          tone="destructive"
          onPress={confirmDelete}
        />
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: { padding: spacing.md, paddingBottom: spacing.xl * 2, gap: spacing.md },
  missing: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  title: { fontSize: 28, fontWeight: '700', letterSpacing: -0.4 },
  datePill: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: radius.pill,
  },
  dateText: { fontSize: 14, fontWeight: '600', fontVariant: ['tabular-nums'] },
  video: { borderRadius: radius.card, overflow: 'hidden' },
  thumb: { width: '100%', aspectRatio: 16 / 9 },
  playOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    alignItems: 'center',
    justifyContent: 'center',
  },
  description: { gap: 2 },
  heading: { fontSize: 12, fontWeight: '700', letterSpacing: 0.8, marginTop: spacing.sm, marginBottom: 2 },
  body: { fontSize: 16, lineHeight: 23 },
  bullet: { flexDirection: 'row', gap: 8 },
  bulletDot: { fontSize: 16, lineHeight: 23 },
  actions: { gap: spacing.sm, marginTop: spacing.sm },
});
