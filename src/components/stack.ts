import type { NativeStackNavigationOptions } from 'expo-router';
import type { Palette } from '@/theme';

/** Header look shared by every tab's stack. */
export function stackOptions(p: Palette): NativeStackNavigationOptions {
  return {
    headerStyle: { backgroundColor: p.background },
    headerTintColor: p.foreground,
    headerTitleStyle: { fontWeight: '600', fontSize: 17 },
    headerShadowVisible: false,
    contentStyle: { backgroundColor: p.background },
    headerLargeTitle: false,
  };
}
