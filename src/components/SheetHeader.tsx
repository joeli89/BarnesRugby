import { Pressable, StyleSheet, Text, View } from 'react-native';

import { spacing, useTheme } from '../theme';

/** Title row for a bottom sheet. Sheets draw their own so nothing collides with the native grabber. */
export function SheetHeader({
  title,
  subtitle,
  left,
  right,
  onLeft,
  onRight,
  rightDisabled,
}: {
  title: string;
  subtitle?: string;
  left?: string;
  right?: string;
  onLeft?: () => void;
  onRight?: () => void;
  rightDisabled?: boolean;
}) {
  const theme = useTheme();
  return (
    <View style={styles.row}>
      <View style={styles.side}>
        {left ? (
          <Pressable accessibilityRole="button" hitSlop={10} onPress={onLeft}>
            <Text style={[styles.action, { color: theme.tint }]}>{left}</Text>
          </Pressable>
        ) : null}
      </View>
      <View style={styles.centre}>
        <Text numberOfLines={1} style={[styles.title, { color: theme.label }]}>
          {title}
        </Text>
        {subtitle ? (
          <Text numberOfLines={1} style={[styles.subtitle, { color: theme.secondary }]}>
            {subtitle}
          </Text>
        ) : null}
      </View>
      <View style={[styles.side, { alignItems: 'flex-end' }]}>
        {right ? (
          <Pressable accessibilityRole="button" hitSlop={10} disabled={rightDisabled} onPress={onRight}>
            <Text
              style={[
                styles.action,
                { color: rightDisabled ? theme.tertiary : theme.tint, fontWeight: '600' },
              ]}>
              {right}
            </Text>
          </Pressable>
        ) : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: spacing.md,
    paddingTop: 18,
    paddingBottom: 10,
  },
  side: { width: 72 },
  centre: { flex: 1, alignItems: 'center' },
  title: { fontSize: 17, fontWeight: '600' },
  subtitle: { fontSize: 12, fontVariant: ['tabular-nums'], marginTop: 1 },
  action: { fontSize: 17 },
});
