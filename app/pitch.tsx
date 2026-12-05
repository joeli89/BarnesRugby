import { Stack, useRouter } from 'expo-router';
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { PitchEditor } from '../src/components/PitchEditor';
import { getDraft, setDraft } from '../src/draft';
import { spacing, useTheme } from '../src/theme';
import type { Layout } from '../src/types';

export default function PitchScreen() {
  const theme = useTheme();
  const router = useRouter();
  const [layout, setLayout] = useState<Layout>(() => getDraft());

  const done = () => {
    setDraft(layout);
    router.back();
  };

  return (
    <View style={{ flex: 1, backgroundColor: theme.background }}>
      <Stack.Screen
        options={{
          title: 'Layout',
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
      <ScrollView
        contentContainerStyle={styles.content}
        contentInsetAdjustmentBehavior="automatic"
        scrollEnabled={false}>
        <PitchEditor layout={layout} onChange={setLayout} />
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  content: { padding: spacing.md, gap: spacing.md },
});
