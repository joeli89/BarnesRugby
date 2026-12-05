import { Stack } from 'expo-router';
import { Platform } from 'react-native';

// iOS 26 headers draw their own glass; adding a blur on top double-stacks the effect.
const legacyBlur = Platform.OS === 'ios' && Number(Platform.Version) < 26 ? ('systemChromeMaterial' as const) : undefined;

export default function AgendaLayout() {
  return (
    <Stack
      screenOptions={{
        // No large title here — the date bar is the heading. Keep a slim transparent
        // bar so Edit and + sit in the usual top-right spot.
        title: '',
        headerLargeTitle: false,
        headerTransparent: true,
        headerBlurEffect: legacyBlur,
        headerShadowVisible: false,
      }}>
      <Stack.Screen name="index" options={{ title: '' }} />
    </Stack>
  );
}
