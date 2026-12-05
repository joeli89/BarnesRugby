import { Stack, useRouter } from 'expo-router';
import { SymbolView } from 'expo-symbols';
import { useMemo, useState } from 'react';
import { FlatList, Pressable, StyleSheet, Text, View } from 'react-native';

import { useData } from '../store';
import { radius, spacing, useTheme } from '../theme';
import type { Drill, DrillKind } from '../types';
import { PitchView } from './Pitch';
import { EmptyState, Row, Separator } from './ui';

function firstLine(description: string): string {
  const line = description
    .split('\n')
    .map((part) => part.trim())
    .find((part) => part.length > 0 && part !== part.toUpperCase());
  return line ?? 'No description yet';
}

const COPY: Record<
  DrillKind,
  { search: string; addLabel: string; emptyTitle: string; emptyMessage: string; symbol: 'square.stack' | 'arrow.triangle.branch' }
> = {
  drill: {
    search: 'Search drills',
    addLabel: 'New drill',
    emptyTitle: 'No drills yet',
    emptyMessage: 'Tap + to add your first drill: a name, what you are looking for, and the layout.',
    symbol: 'square.stack',
  },
  move: {
    search: 'Search moves',
    addLabel: 'New move',
    emptyTitle: 'No moves yet',
    emptyMessage: 'Tap + to add a move: the call, who does what, and the shape of it.',
    symbol: 'arrow.triangle.branch',
  },
};

/** The searchable list behind the Drills and Moves tabs. */
export function LibraryList({ kind }: { kind: DrillKind }) {
  const theme = useTheme();
  const router = useRouter();
  const { drills, ready, error } = useData();
  const [query, setQuery] = useState('');
  const copy = COPY[kind];

  const filtered = useMemo(() => {
    const needle = query.trim().toLowerCase();
    const ofKind = drills.filter((drill) => drill.kind === kind);
    if (!needle) return ofKind;
    return ofKind.filter(
      (drill) =>
        drill.name.toLowerCase().includes(needle) ||
        drill.description.toLowerCase().includes(needle)
    );
  }, [drills, query, kind]);

  const renderItem = ({ item, index }: { item: Drill; index: number }) => (
    <>
      <Row
        title={item.name || 'Untitled'}
        subtitle={firstLine(item.description)}
        leading={<PitchView layout={item.layout} style={{ width: 96, borderRadius: 10 }} />}
        first={index === 0}
        last={index === filtered.length - 1}
        onPress={() => router.push({ pathname: '/drill/[id]', params: { id: item.id } })}
      />
      {index < filtered.length - 1 ? <Separator inset={124} /> : null}
    </>
  );

  return (
    <>
      <Stack.Screen
        options={{
          headerRight: () => (
            <Pressable
              accessibilityLabel={copy.addLabel}
              accessibilityRole="button"
              hitSlop={12}
              onPress={() => router.push({ pathname: '/edit', params: { kind } })}>
              <SymbolView name="plus" size={19} tintColor={theme.tint} weight="semibold" />
            </Pressable>
          ),
          headerSearchBarOptions: {
            placeholder: copy.search,
            hideWhenScrolling: false,
            onChangeText: (event) => setQuery(event.nativeEvent.text),
          },
        }}
      />
      <FlatList
        data={filtered}
        keyExtractor={(item) => item.id}
        renderItem={renderItem}
        contentInsetAdjustmentBehavior="automatic"
        automaticallyAdjustsScrollIndicatorInsets
        contentContainerStyle={styles.list}
        style={[styles.group, { backgroundColor: theme.background }]}
        ListHeaderComponent={
          error ? (
            <View style={[styles.error, { backgroundColor: theme.card, borderColor: theme.destructive }]}>
              <Text style={{ color: theme.destructive, fontWeight: '600' }}>{error}</Text>
            </View>
          ) : null
        }
        ListEmptyComponent={
          ready && !error ? (
            <EmptyState
              symbol={copy.symbol}
              title={query ? 'Nothing matches' : copy.emptyTitle}
              message={query ? 'Try a different word.' : copy.emptyMessage}
            />
          ) : null
        }
      />
    </>
  );
}

const styles = StyleSheet.create({
  list: { padding: spacing.md, paddingBottom: spacing.xl * 3 },
  group: { flex: 1 },
  error: {
    padding: spacing.md,
    borderRadius: radius.card,
    borderWidth: StyleSheet.hairlineWidth,
    marginBottom: spacing.md,
  },
});
