import { DarkTheme, DefaultTheme, ThemeProvider } from '@react-navigation/native';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import { useColorScheme } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';

import { useTheme } from '../src/theme';
import { bootstrap } from '../src/store';

export default function RootLayout() {
  const scheme = useColorScheme();
  const theme = useTheme();

  useEffect(() => {
    bootstrap();
  }, []);

  const navigationTheme = {
    ...(scheme === 'dark' ? DarkTheme : DefaultTheme),
    colors: {
      ...(scheme === 'dark' ? DarkTheme : DefaultTheme).colors,
      background: theme.background,
      card: theme.card,
      text: theme.label,
      border: theme.separator,
      primary: theme.tint,
    },
  };

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <ThemeProvider value={navigationTheme}>
        <StatusBar style="auto" />
        <Stack>
          <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
          <Stack.Screen name="drill/[id]" options={{ title: '' }} />
          <Stack.Screen name="edit" options={{ presentation: 'modal' }} />
          <Stack.Screen name="pitch" options={{ presentation: 'fullScreenModal' }} />
          <Stack.Screen name="schedule" options={{ presentation: 'modal' }} />
          <Stack.Screen name="notes" options={{ presentation: 'modal' }} />
          <Stack.Screen
            name="block"
            options={{
              presentation: 'formSheet',
              headerShown: false,
              sheetAllowedDetents: 'fitToContents',
              sheetGrabberVisible: true,
              contentStyle: { backgroundColor: theme.background },
            }}
          />
          <Stack.Screen
            name="session-notes"
            options={{
              presentation: 'formSheet',
              headerShown: false,
              sheetAllowedDetents: [0.45, 1],
              sheetInitialDetentIndex: 0,
              sheetGrabberVisible: true,
              contentStyle: { backgroundColor: theme.background },
            }}
          />
          <Stack.Screen name="pick-drill" options={{ presentation: 'modal' }} />
          <Stack.Screen name="pick-coaches" options={{ presentation: 'modal' }} />
          <Stack.Screen name="index" options={{ headerShown: false }} />
        </Stack>
      </ThemeProvider>
    </GestureHandlerRootView>
  );
}
