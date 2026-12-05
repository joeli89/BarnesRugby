import * as Haptics from 'expo-haptics';
import { Stack, useRouter } from 'expo-router';
import { SymbolView } from 'expo-symbols';
import { useEffect, useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';

import { getBlockDraft, setBlockDraft } from '../src/draft';
import { getCoachName } from '../src/prefs';
import { useData } from '../src/store';
import { radius, spacing, useTheme } from '../src/theme';

/**
 * Layer 3: who's running this drill. No accounts, so the list is every name the app has
 * seen — coaches on other drills, comment authors, and you — plus a box to add one.
 */
export default function PickCoachesSheet() {
  const theme = useTheme();
  const router = useRouter();
  const { sessions } = useData();
  const [chosen, setChosen] = useState<string[]>(() => getBlockDraft().coaches);
  const [me, setMe] = useState('');
  const [extra, setExtra] = useState<string[]>([]);
  const [text, setText] = useState('');

  useEffect(() => {
    getCoachName().then(setMe);
  }, []);

  const known = useMemo(() => {
    const names = new Set<string>();
    if (me) names.add(me);
    for (const session of sessions) {
      for (const block of session.blocks) for (const name of block.coaches ?? []) names.add(name);
      for (const note of session.notes) names.add(note.author);
    }
    for (const name of extra) names.add(name);
    for (const name of chosen) names.add(name);
    return [...names].sort((a, b) => a.localeCompare(b));
  }, [sessions, me, extra, chosen]);

  const toggle = (name: string) => {
    Haptics.selectionAsync();
    setChosen((current) =>
      current.includes(name) ? current.filter((n) => n !== name) : [...current, name]
    );
  };

  const addName = () => {
    const name = text.trim();
    if (!name) return;
    setExtra((current) => [...current, name]);
    if (!chosen.includes(name)) setChosen((current) => [...current, name]);
    setText('');
  };

  const done = () => {
    setBlockDraft({ coaches: chosen });
    router.back();
  };

  return (
    <View style={{ flex: 1, backgroundColor: theme.background }}>
      <Stack.Screen
        options={{
          title: 'Coaches',
          headerLeft: () => (
            <Pressable accessibilityRole="button" hitSlop={12} onPress={() => router.back()}>
              <Text style={{ color: theme.tint, fontSize: 17 }}>Cancel</Text>
            </Pressable>
          ),
          headerRight: () => (
            <Pressable accessibilityRole="button" hitSlop={12} onPress={done}>
              <Text style={{ color: theme.tint, fontSize: 17, fontWeight: '600' }}>Done</Text>
            </Pressable>
          ),
        }}
      />

      <ScrollView contentContainerStyle={styles.list} keyboardShouldPersistTaps="handled">
        {known.map((name) => {
          const selected = chosen.includes(name);
          return (
            <Pressable
              key={name}
              accessibilityRole="button"
              accessibilityState={{ selected }}
              onPress={() => toggle(name)}
              style={({ pressed }) => [
                styles.row,
                {
                  backgroundColor: selected ? theme.tintSoft : pressed ? theme.cardPressed : theme.card,
                  borderColor: selected ? theme.tint : theme.separator,
                },
              ]}>
              <SymbolView
                name={selected ? 'checkmark.circle.fill' : 'circle'}
                size={22}
                tintColor={selected ? theme.tint : theme.tertiary}
              />
              <Text style={[styles.rowText, { color: theme.label }]}>
                {name}
                {name === me ? <Text style={{ color: theme.tertiary }}>  (you)</Text> : null}
              </Text>
            </Pressable>
          );
        })}

        <View style={[styles.add, { backgroundColor: theme.card, borderColor: theme.separator }]}>
          <TextInput
            value={text}
            onChangeText={setText}
            placeholder="Add a name"
            placeholderTextColor={theme.tertiary}
            autoCapitalize="words"
            returnKeyType="done"
            onSubmitEditing={addName}
            style={[styles.addInput, { color: theme.label }]}
          />
          {text.trim() ? (
            <Pressable accessibilityRole="button" accessibilityLabel="Add" hitSlop={8} onPress={addName}>
              <SymbolView name="plus.circle.fill" size={26} tintColor={theme.tint} />
            </Pressable>
          ) : null}
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  list: { padding: spacing.md, gap: spacing.xs, paddingBottom: spacing.xl * 2 },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingHorizontal: spacing.md,
    paddingVertical: 13,
    borderRadius: radius.control,
    borderWidth: StyleSheet.hairlineWidth,
  },
  rowText: { flex: 1, fontSize: 16, fontWeight: '600' },
  add: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: spacing.sm,
    paddingLeft: spacing.md,
    paddingRight: 8,
    minHeight: 48,
    borderRadius: radius.control,
    borderWidth: StyleSheet.hairlineWidth,
  },
  addInput: { flex: 1, fontSize: 16, paddingVertical: 10 },
});
