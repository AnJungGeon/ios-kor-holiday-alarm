import { router, Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import { AppState } from 'react-native';
import { opened } from '../sync';
import { useColors } from '../ui';

export default function Layout() {
  const c = useColors();
  useEffect(() => {
    // 다시 알림을 맞췄으면 결과가 보이는 알람 화면으로 간다.
    const open = () => opened().then((snoozed) => snoozed && router.navigate('/'));
    open();
    const sub = AppState.addEventListener('change', (s) => s === 'active' && open());
    return () => sub.remove();
  }, []);
  return (
    <>
      <StatusBar style="auto" />
      <Stack screenOptions={{ headerStyle: { backgroundColor: c.bg }, headerTintColor: c.text, headerTitleStyle: { fontWeight: '700' }, headerShadowVisible: false }}>
        <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
        <Stack.Screen name="edit" options={{ presentation: 'modal', title: '알람' }} />
      </Stack>
    </>
  );
}
