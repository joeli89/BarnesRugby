import { useLocalSearchParams, useRouter } from 'expo-router';
import { StyleSheet, Text, View } from 'react-native';

import { SheetHeader } from '../src/components/SheetHeader';
import { PrimaryButton } from '../src/components/ui';
import { useData } from '../src/store';
import { spacing, useTheme } from '../src/theme';
import { fmtDate } from '../src/types';

/** Bottom sheet: the pre-session note for the coaches, read-only with an Edit escape hatch. */
export default function SessionNotesSheet() {
  const theme = useTheme();
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { sessions } = useData();
  const session = sessions.find((item) => item.id === id);

  const edit = () => {
    router.back();
    // Let the sheet finish dismissing before the next one presents.
    setTimeout(() => router.push({ pathname: '/schedule', params: { id } }), 350);
  };

  return (
    <View style={{ flex: 1, backgroundColor: theme.background }}>
      <SheetHeader
        title="Session notes"
        subtitle={session ? fmtDate(session.date, 'short') : undefined}
        left="Done"
        onLeft={() => router.back()}
        right={session?.note ? 'Edit' : undefined}
        onRight={edit}
      />
      <View style={styles.body}>
        {session?.note ? (
          <Text style={[styles.note, { color: theme.label }]}>{session.note}</Text>
        ) : (
          <>
            <Text style={[styles.empty, { color: theme.secondary }]}>
              Nothing written for this session yet. Who's on which grid, kit to bring, anything the
              coaches should know before they arrive.
            </Text>
            <PrimaryButton title="Add notes" symbol="square.and.pencil" onPress={edit} />
          </>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  body: { paddingHorizontal: spacing.lg, paddingTop: spacing.xs, paddingBottom: spacing.xl + 8, gap: spacing.md },
  note: { fontSize: 19, lineHeight: 28 },
  empty: { fontSize: 15, lineHeight: 21 },
});
