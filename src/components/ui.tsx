import { SymbolView, type SFSymbol } from 'expo-symbols';
import React from 'react';
import { Pressable, StyleSheet, Text, View, type ViewStyle } from 'react-native';

import { radius, spacing, useTheme } from '../theme';

export function SectionHeader({ children }: { children: string }) {
  const theme = useTheme();
  return <Text style={[styles.sectionHeader, { color: theme.secondary }]}>{children}</Text>;
}

export function Card({ children, style }: { children: React.ReactNode; style?: ViewStyle }) {
  const theme = useTheme();
  return (
    <View
      style={[
        styles.card,
        { backgroundColor: theme.card, borderColor: theme.separator },
        style,
      ]}>
      {children}
    </View>
  );
}

export function Row({
  title,
  subtitle,
  detail,
  leading,
  onPress,
  first,
  last,
  destructive,
}: {
  title: string;
  subtitle?: string;
  detail?: string;
  leading?: React.ReactNode;
  onPress?: () => void;
  first?: boolean;
  last?: boolean;
  destructive?: boolean;
}) {
  const theme = useTheme();
  const content = (pressed: boolean) => (
    <View
      style={[
        styles.row,
        {
          backgroundColor: pressed ? theme.cardPressed : theme.card,
          borderTopLeftRadius: first ? radius.card : 0,
          borderTopRightRadius: first ? radius.card : 0,
          borderBottomLeftRadius: last ? radius.card : 0,
          borderBottomRightRadius: last ? radius.card : 0,
        },
      ]}>
      {leading ? <View style={styles.leading}>{leading}</View> : null}
      <View style={styles.rowText}>
        <Text
          numberOfLines={1}
          style={[styles.rowTitle, { color: destructive ? theme.destructive : theme.label }]}>
          {title}
        </Text>
        {subtitle ? (
          <Text numberOfLines={2} style={[styles.rowSubtitle, { color: theme.secondary }]}>
            {subtitle}
          </Text>
        ) : null}
      </View>
      {detail ? <Text style={[styles.rowDetail, { color: theme.tertiary }]}>{detail}</Text> : null}
      {onPress && !destructive ? (
        <SymbolView name="chevron.right" size={13} tintColor={theme.tertiary} weight="semibold" />
      ) : null}
    </View>
  );

  if (!onPress) return content(false);
  return (
    <Pressable accessibilityRole="button" onPress={onPress}>
      {({ pressed }) => content(pressed)}
    </Pressable>
  );
}

export function Separator({ inset = 16 }: { inset?: number }) {
  const theme = useTheme();
  return (
    <View style={{ height: StyleSheet.hairlineWidth, backgroundColor: theme.separator, marginLeft: inset }} />
  );
}

export function EmptyState({
  symbol,
  title,
  message,
}: {
  symbol: SFSymbol;
  title: string;
  message: string;
}) {
  const theme = useTheme();
  return (
    <View style={styles.empty}>
      <SymbolView name={symbol} size={46} tintColor={theme.tertiary} weight="light" />
      <Text style={[styles.emptyTitle, { color: theme.label }]}>{title}</Text>
      <Text style={[styles.emptyMessage, { color: theme.secondary }]}>{message}</Text>
    </View>
  );
}

export function PrimaryButton({
  title,
  symbol,
  onPress,
  tone = 'tint',
}: {
  title: string;
  symbol?: SFSymbol;
  onPress: () => void;
  tone?: 'tint' | 'plain' | 'destructive';
}) {
  const theme = useTheme();
  const background = tone === 'tint' ? theme.tint : theme.card;
  const color = tone === 'tint' ? '#FFFFFF' : tone === 'destructive' ? theme.destructive : theme.label;

  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      style={({ pressed }) => [
        styles.button,
        {
          backgroundColor: pressed && tone !== 'tint' ? theme.cardPressed : background,
          opacity: pressed && tone === 'tint' ? 0.85 : 1,
          borderColor: theme.separator,
          borderWidth: tone === 'tint' ? 0 : StyleSheet.hairlineWidth,
        },
      ]}>
      {symbol ? <SymbolView name={symbol} size={17} tintColor={color} weight="semibold" /> : null}
      <Text style={[styles.buttonText, { color }]}>{title}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  sectionHeader: {
    fontSize: 13,
    fontWeight: '600',
    textTransform: 'uppercase',
    letterSpacing: 0.6,
    marginBottom: spacing.xs,
    marginLeft: spacing.md,
  },
  card: {
    borderRadius: radius.card,
    borderWidth: StyleSheet.hairlineWidth,
    overflow: 'hidden',
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingHorizontal: spacing.md,
    paddingVertical: 12,
    minHeight: 76,
  },
  leading: { alignItems: 'center', justifyContent: 'center' },
  rowText: { flex: 1, gap: 2 },
  rowTitle: { fontSize: 17, fontWeight: '600' },
  rowSubtitle: { fontSize: 14, lineHeight: 19 },
  rowDetail: { fontSize: 15 },
  empty: { alignItems: 'center', gap: spacing.sm, paddingVertical: spacing.xl * 2, paddingHorizontal: spacing.lg },
  emptyTitle: { fontSize: 19, fontWeight: '700', marginTop: spacing.xs },
  emptyMessage: { fontSize: 15, textAlign: 'center', lineHeight: 21, maxWidth: 300 },
  button: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
    paddingVertical: 15,
    borderRadius: radius.control,
  },
  buttonText: { fontSize: 17, fontWeight: '600' },
});
