import type { ReactNode } from 'react';
import { Platform, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useColors } from '../theme';

export function Screen({ title, action, children }: { title?: string; action?: ReactNode; children: ReactNode }) {
  const c = useColors();
  const { top } = useSafeAreaInsets();
  const paddingTop = top + (Platform.OS === 'web' ? 80 : 16);
  return (
    <ScrollView
      style={{ backgroundColor: c.bg }}
      contentContainerStyle={[styles.screen, title ? { paddingTop } : null]}
      contentInsetAdjustmentBehavior={title ? 'never' : 'automatic'}
      keyboardShouldPersistTaps="handled"
    >
      {title && (
        <View style={styles.head}>
          <Text accessibilityRole="header" style={[styles.title, { color: c.text }]}>{title}</Text>
          {action}
        </View>
      )}
      {children}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: { padding: 16, paddingBottom: 120, width: '100%', maxWidth: 560, alignSelf: 'center' },
  head: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 },
  title: { fontSize: 32, fontWeight: '800', letterSpacing: -0.5 },
});
