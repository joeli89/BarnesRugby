import * as Haptics from 'expo-haptics';
import { SymbolView } from 'expo-symbols';
import { useEffect, useState } from 'react';
import { Alert, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';

import { getCoachName, setCoachName } from '../prefs';
import { radius, spacing, useTheme } from '../theme';
import { uid, type Note } from '../types';

const AVATAR_COLOURS = ['#D61C22', '#1C3F94', '#0F7A47', '#B45309', '#6D28D9', '#0E7490'];

function avatarColour(name: string): string {
  let hash = 0;
  for (const ch of name) hash = (hash * 31 + ch.charCodeAt(0)) >>> 0;
  return AVATAR_COLOURS[hash % AVATAR_COLOURS.length];
}

function initials(name: string): string {
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? '')
    .join('');
}

function ago(ts: number): string {
  const s = Math.max(0, Math.round((Date.now() - ts) / 1000));
  if (s < 60) return 'now';
  const m = Math.round(s / 60);
  if (m < 60) return `${m}m`;
  const h = Math.round(m / 60);
  if (h < 24) return `${h}h`;
  const d = Math.round(h / 24);
  if (d < 7) return `${d}d`;
  const w = Math.round(d / 7);
  if (w < 5) return `${w}w`;
  return new Date(ts).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' });
}

function Avatar({ name, size = 34 }: { name: string; size?: number }) {
  const theme = useTheme();
  const label = initials(name);
  return (
    <View
      style={[
        styles.avatar,
        {
          width: size,
          height: size,
          borderRadius: size / 2,
          backgroundColor: label ? avatarColour(name) : theme.separator,
        },
      ]}>
      {label ? (
        <Text style={[styles.avatarText, { fontSize: size * 0.4 }]}>{label}</Text>
      ) : (
        <SymbolView name="person.fill" size={size * 0.5} tintColor={theme.tertiary} />
      )}
    </View>
  );
}

/** Ask for the coach's name once, then remember it on this phone. */
function askForName(): Promise<string | null> {
  return new Promise((resolve) => {
    Alert.prompt(
      'Your name',
      'Shown next to your comments so the other coaches know who saw what.',
      [
        { text: 'Cancel', style: 'cancel', onPress: () => resolve(null) },
        { text: 'Save', onPress: (value?: string) => resolve(value?.trim() ? value.trim() : null) },
      ],
      'plain-text',
      '',
      'default'
    );
  });
}

/**
 * Comments under a session, the way they sit under a post.
 * Written after training, read before the next one.
 */
export function Comments({
  notes,
  onChange,
}: {
  notes: Note[];
  onChange: (next: Note[]) => void;
}) {
  const theme = useTheme();
  const [me, setMe] = useState('');
  const [text, setText] = useState('');

  useEffect(() => {
    getCoachName().then(setMe);
  }, []);

  const post = async () => {
    const body = text.trim();
    if (!body) return;
    let author = me;
    if (!author) {
      const name = await askForName();
      if (!name) return;
      author = name;
      setMe(name);
      await setCoachName(name);
    }
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    onChange([...notes, { id: uid(), author, text: body, createdAt: Date.now() }]);
    setText('');
  };

  const remove = (note: Note) => {
    Alert.alert('Delete this comment?', undefined, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: () => onChange(notes.filter((n) => n.id !== note.id)),
      },
    ]);
  };

  const changeName = async () => {
    const name = await askForName();
    if (!name) return;
    setMe(name);
    await setCoachName(name);
  };

  return (
    <View style={[styles.wrap, { backgroundColor: theme.card }]}>
      {notes.length === 0
        ? null
        : notes.map((note) => (
          <Pressable
            key={note.id}
            accessibilityRole="button"
            accessibilityHint="Hold to delete"
            onLongPress={() => remove(note)}
            delayLongPress={400}
            style={({ pressed }) => [styles.comment, { opacity: pressed ? 0.6 : 1 }]}>
            <Avatar name={note.author} />
            <View style={styles.bubbleColumn}>
              <View style={[styles.bubble, { backgroundColor: theme.background }]}>
                <Text style={[styles.author, { color: theme.label }]}>{note.author}</Text>
                <Text style={[styles.body, { color: theme.label }]}>{note.text}</Text>
              </View>
              <Text style={[styles.meta, { color: theme.tertiary }]}>{ago(note.createdAt)}</Text>
            </View>
          </Pressable>
        ))}

      <View style={styles.composer}>
        <Avatar name={me} size={32} />
        <View style={[styles.inputWrap, { backgroundColor: theme.background, borderColor: theme.separator }]}>
          <TextInput
            value={text}
            onChangeText={setText}
            placeholder="Write a comment…"
            placeholderTextColor={theme.tertiary}
            multiline
            style={[styles.input, { color: theme.label }]}
          />
          {text.trim() ? (
            <Pressable accessibilityRole="button" accessibilityLabel="Post" onPress={post} hitSlop={8}>
              <SymbolView name="arrow.up.circle.fill" size={28} tintColor={theme.tint} />
            </Pressable>
          ) : null}
        </View>
      </View>

      <Pressable accessibilityRole="button" onPress={changeName} hitSlop={8} style={styles.footer}>
        <Text style={[styles.me, { color: theme.tertiary }]}>{me ? `Posting as ${me}` : 'Set your name'}</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    gap: spacing.sm,
    marginHorizontal: spacing.md,
    padding: spacing.md,
    borderRadius: radius.card,
  },
  footer: { alignSelf: 'flex-end', paddingTop: 2 },
  me: { fontSize: 12, fontWeight: '500' },
  comment: { flexDirection: 'row', gap: spacing.sm, alignItems: 'flex-start' },
  avatar: { alignItems: 'center', justifyContent: 'center' },
  avatarText: { color: '#FFFFFF', fontWeight: '700' },
  bubbleColumn: { flex: 1, gap: 3 },
  bubble: { borderRadius: 16, paddingHorizontal: 12, paddingVertical: 8, gap: 1 },
  author: { fontSize: 13, fontWeight: '700' },
  body: { fontSize: 15, lineHeight: 20 },
  meta: { fontSize: 12, marginLeft: 12 },
  composer: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, marginTop: spacing.xs },
  inputWrap: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 20,
    borderWidth: StyleSheet.hairlineWidth,
    paddingLeft: 14,
    paddingRight: 6,
    minHeight: 40,
  },
  input: { flex: 1, fontSize: 15, lineHeight: 20, paddingVertical: 10, maxHeight: 120 },
});
