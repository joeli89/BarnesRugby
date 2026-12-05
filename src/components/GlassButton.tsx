import { GlassView, isLiquidGlassAvailable } from 'expo-glass-effect';
import { SymbolView, type SFSymbol } from 'expo-symbols';
import { Pressable, StyleSheet, View } from 'react-native';

import { useTheme } from '../theme';

const glass = isLiquidGlassAvailable();

/**
 * A round Liquid Glass button on iOS 26; a translucent circle everywhere else.
 * Used for the ‹ › session navigation.
 */
export function GlassCircleButton({
  symbol,
  size = 44,
  onPress,
  disabled,
  accessibilityLabel,
}: {
  symbol: SFSymbol;
  size?: number;
  onPress: () => void;
  disabled?: boolean;
  accessibilityLabel: string;
}) {
  const theme = useTheme();
  const icon = (
    <SymbolView name={symbol} size={size * 0.4} tintColor={theme.tint} weight="semibold" />
  );

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      disabled={disabled}
      onPress={onPress}
      hitSlop={6}
      style={({ pressed }) => ({ opacity: disabled ? 0.3 : pressed && !glass ? 0.6 : 1 })}>
      {glass ? (
        <GlassView
          isInteractive
          glassEffectStyle="regular"
          style={[styles.circle, { width: size, height: size, borderRadius: size / 2 }]}>
          {icon}
        </GlassView>
      ) : (
        <View
          style={[
            styles.circle,
            {
              width: size,
              height: size,
              borderRadius: size / 2,
              backgroundColor: theme.card,
              borderWidth: StyleSheet.hairlineWidth,
              borderColor: theme.separator,
            },
          ]}>
          {icon}
        </View>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  circle: { alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
});
