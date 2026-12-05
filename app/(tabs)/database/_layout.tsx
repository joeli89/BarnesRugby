import { Stack } from 'expo-router';


export default function DatabaseLayout() {
  return (
    <Stack
      screenOptions={{
        headerLargeTitle: true,
        headerShadowVisible: false,
        headerLargeTitleShadowVisible: false,
      }}>
      <Stack.Screen name="index" options={{ title: 'Drills' }} />
    </Stack>
  );
}
