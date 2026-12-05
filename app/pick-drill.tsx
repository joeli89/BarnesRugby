import * as Haptics from 'expo-haptics';
import { Stack, useRouter } from 'expo-router';
import { SymbolView } from 'expo-symbols';
import { useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';

import { PitchView } from '../src/components/Pitch';
import { EmptyState } from '../src/components/ui';
import { getBlockDraft, setBlockDraft } from '../src/draft';
import { useData } from '../src/store';
import { radius, spacing, useTheme } from '../src/theme';

/** Layer 3: choose the drill. Writes to the block draft and pops. */
export default function PickDrillSheet() {
  const theme = useTheme();
  const router = useRouter();
  const { drills } = useData();
  const [query, setQuery] = useState('');
  const current = getBlockDraft().drillId;

  const library = useMemo(() => {
    const needle = query.trim().toLowerCase();
    return drills
      .filter((drill) => drill.kind === 'drill')
      .filter((drill) => !needle || drill.name.toLowerCase().includes(needle));
  }, [drills, query]);

  const choose = (id: string) => {
    Haptics.selectionAsync();
    setBlockDraft({ drillId: id });
    router.back();
  };

  return (
    <View style={{ flex: 1, backgroundColor: theme.background }}>
      <Stack.Screen
        options={{
          title: 'Choose a drill',
          headerLeft: () => (
            <Pressable accessibilityRole="button" hitSlop={12} onPress={() => router.back()}>
              <Text style={{ color: theme.tint, fontSize: 17 }}>Cancel</Text>
            </Pressable>
          ),
        }}
      />

      <View style={[styles.search, { backgroundColor: theme.card, borderColor: theme.separator, marginTop: spacing.md }]}>
        <SymbolView name="magnifyingglass" size={15} tintColor={theme.tertiary} />
        <TextInput
          value={query}
          onChangeText={setQuery}
          placeholder="Search drills"
          placeholderTextColor={theme.tertiary}
          autoCorrect={false}
          clearButtonMode="while-editing"
          style={[styles.searchInput, { color: theme.label }]}
        />
      </View>

      <ScrollView contentContainerStyle={styles.list} keyboardShouldPersistTaps="handled" keyboardDismissMode="on-drag">
        {library.length === 0 ? (
          <EmptyState
            symbol="square.stack"
            title={query ? 'Nothing matches' : 'No drills yet'}
            message={query ? 'Try a different word.' : 'Add a drill on the Drills tab first.'}
          />
        ) : (
          library.map((drill) => {
            const selected = drill.id === current;
            return (
              <Pressable
                key={drill.id}
                accessibilityRole="button"
                accessibilityState={{ selected }}
                onPress={() => choose(drill.id)}
                style={({ pressed }) => [
                  styles.row,
                  {
                    backgroundColor: pressed ? theme.cardPressed : theme.card,
                    borderColor: selected ? theme.tint : theme.separator,
                  },
                ]}>
                <PitchView layout={drill.layout} style={{ width: 58, borderRadius: 8 }} />
                <Text numberOfLines={2} style={[styles.rowText, { color: theme.label }]}>
                  {drill.name || 'Untitled'}
                </Text>
                {selected ? (
                  <SymbolView name="checkmark" size={16} tintColor={theme.tint} weight="bold" />
                ) : null}
              </Pressable>
            );
          })
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  search: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginHorizontal: spacing.md,
    marginBottom: spacing.sm,
    paddingHorizontal: 12,
    height: 38,
    borderRadius: radius.control,
    borderWidth: StyleSheet.hairlineWidth,
  },
  searchInput: { flex: 1, fontSize: 16 },
  list: { paddingHorizontal: spacing.md, gap: spacing.xs, paddingBottom: spacing.xl * 2 },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingHorizontal: spacing.sm,
    paddingVertical: 8,
    borderRadius: radius.control,
    borderWidth: StyleSheet.hairlineWidth,
  },
  rowText: { flex: 1, fontSize: 16, fontWeight: '600' },
});
