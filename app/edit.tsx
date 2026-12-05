import * as Haptics from 'expo-haptics';
import { Stack, useFocusEffect, useLocalSearchParams, useRouter } from 'expo-router';
import { SymbolView } from 'expo-symbols';
import { useCallback, useRef, useState } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';

import { PitchView } from '../src/components/Pitch';
import { Card, SectionHeader } from '../src/components/ui';
import { draftVersion, getDraft, setDraft } from '../src/draft';
import { saveDrill, useData } from '../src/store';
import { radius, spacing, useTheme } from '../src/theme';
import { newDrill, type Drill, type DrillKind } from '../src/types';

export default function EditScreen() {
  const theme = useTheme();
  const router = useRouter();
  const { id, kind } = useLocalSearchParams<{ id?: string; kind?: DrillKind }>();
  const { drills } = useData();

  const existing = drills.find((item) => item.id === id);
  const [draft, setLocal] = useState<Drill>(
    () => existing ?? newDrill(kind === 'move' ? 'move' : 'drill')
  );
  const isMove = draft.kind === 'move';
  const seenVersion = useRef(draftVersion());

  // The pitch editor is a separate screen; pick up whatever it left behind.
  useFocusEffect(
    useCallback(() => {
      if (draftVersion() !== seenVersion.current) {
        seenVersion.current = draftVersion();
        setLocal((current) => ({ ...current, layout: getDraft() }));
      }
    }, [])
  );

  const openPitch = () => {
    setDraft(draft.layout);
    seenVersion.current = draftVersion();
    router.push('/pitch');
  };

  const canSave = draft.name.trim().length > 0;

  const save = async () => {
    if (!canSave) return;
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    await saveDrill({ ...draft, name: draft.name.trim() });
    router.back();
  };

  const update = <K extends keyof Drill>(key: K, value: Drill[K]) =>
    setLocal((current) => ({ ...current, [key]: value }));

  const inputStyle = [styles.input, { color: theme.label }];

  return (
    <KeyboardAvoidingView
      style={{ flex: 1, backgroundColor: theme.background }}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <Stack.Screen
        options={{
          title: existing ? (isMove ? 'Edit move' : 'Edit drill') : isMove ? 'New move' : 'New drill',
          headerLeft: () => (
            <Pressable accessibilityRole="button" hitSlop={12} onPress={() => router.back()}>
              <Text style={{ color: theme.tint, fontSize: 17 }}>Cancel</Text>
            </Pressable>
          ),
          headerRight: () => (
            <Pressable accessibilityRole="button" hitSlop={12} disabled={!canSave} onPress={save}>
              <Text
                style={{
                  color: canSave ? theme.tint : theme.tertiary,
                  fontSize: 17,
                  fontWeight: '600',
                }}>
                Save
              </Text>
            </Pressable>
          ),
        }}
      />

      <ScrollView
        contentContainerStyle={styles.content}
        keyboardDismissMode="interactive"
        contentInsetAdjustmentBehavior="automatic">
        <View>
          <SectionHeader>Name</SectionHeader>
          <Card>
            <TextInput
              value={draft.name}
              onChangeText={(text) => update('name', text)}
              placeholder={isMove ? 'Miss One' : 'Shoulder to Shoulder'}
              placeholderTextColor={theme.tertiary}
              style={inputStyle}
              autoFocus={!existing}
              returnKeyType="next"
            />
          </Card>
        </View>

        <View>
          <SectionHeader>Video</SectionHeader>
          <Card>
            <TextInput
              value={draft.youtubeUrl ?? ''}
              onChangeText={(text) => update('youtubeUrl', text.trim() ? text.trim() : null)}
              placeholder="YouTube link (optional)"
              placeholderTextColor={theme.tertiary}
              style={inputStyle}
              autoCapitalize="none"
              autoCorrect={false}
              keyboardType="url"
            />
          </Card>
        </View>

        <View>
          <SectionHeader>Layout</SectionHeader>
          <Pressable onPress={openPitch} accessibilityRole="button">
            {({ pressed }) => (
              <View style={{ opacity: pressed ? 0.8 : 1, gap: spacing.sm }}>
                <PitchView layout={draft.layout} />
                <View style={[styles.layoutHint, { backgroundColor: theme.card, borderColor: theme.separator }]}>
                  <SymbolView name="pencil.tip.crop.circle" size={17} tintColor={theme.tint} />
                  <Text style={{ color: theme.tint, fontSize: 16, fontWeight: '600' }}>
                    {draft.layout.markers.length + draft.layout.strokes.length > 0
                      ? 'Edit the layout'
                      : 'Draw the layout'}
                  </Text>
                </View>
              </View>
            )}
          </Pressable>
        </View>

        <View>
          <SectionHeader>Description</SectionHeader>
          <Card>
            <TextInput
              value={draft.description}
              onChangeText={(text) => update('description', text)}
              placeholder={
                isMove
                  ? 'CALL\n"Miss" — from 10.\n\nWHO DOES WHAT\n• ...'
                  : 'SET UP\n20m x 15m channel, four cones.\n\nWHAT WE ARE LOOKING FOR\n• ...'
              }
              placeholderTextColor={theme.tertiary}
              style={[inputStyle, styles.multiline]}
              multiline
              textAlignVertical="top"
            />
          </Card>
          <Text style={[styles.footnote, { color: theme.tertiary }]}>
            {isMove
              ? 'Write it for the boys. The call, who does what, and what it should look like.'
              : 'Write it for whoever is running the station, not for you. Setup, what you are looking for, and what to change if it goes wrong.'}
          </Text>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  content: { padding: spacing.md, paddingBottom: spacing.xl * 2, gap: spacing.lg },
  input: { fontSize: 17, paddingHorizontal: spacing.md, paddingVertical: 14 },
  multiline: { minHeight: 220, paddingTop: 14, lineHeight: 22 },
  layoutHint: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
    paddingVertical: 13,
    borderRadius: radius.control,
    borderWidth: StyleSheet.hairlineWidth,
  },
  footnote: { fontSize: 13, lineHeight: 18, marginTop: spacing.xs, marginHorizontal: spacing.md },
});
