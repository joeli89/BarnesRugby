import { NativeTabs } from 'expo-router/unstable-native-tabs';

import { useTheme } from '../../src/theme';

export default function TabsLayout() {
  const theme = useTheme();

  return (
    <NativeTabs tintColor={theme.tint} minimizeBehavior="onScrollDown">
      <NativeTabs.Trigger name="database">
        <NativeTabs.Trigger.Icon
          sf={{ default: 'square.stack', selected: 'square.stack.fill' }}
          md="inventory_2"
        />
        <NativeTabs.Trigger.Label>Drills</NativeTabs.Trigger.Label>
      </NativeTabs.Trigger>

      <NativeTabs.Trigger name="moves">
        <NativeTabs.Trigger.Icon
          sf={{ default: 'arrow.triangle.branch', selected: 'arrow.triangle.branch' }}
          md="alt_route"
        />
        <NativeTabs.Trigger.Label>Moves</NativeTabs.Trigger.Label>
      </NativeTabs.Trigger>

      <NativeTabs.Trigger name="agenda">
        <NativeTabs.Trigger.Icon sf={{ default: 'calendar', selected: 'calendar' }} md="calendar_month" />
        <NativeTabs.Trigger.Label>Sessions</NativeTabs.Trigger.Label>
      </NativeTabs.Trigger>
    </NativeTabs>
  );
}
