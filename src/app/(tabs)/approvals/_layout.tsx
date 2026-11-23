import { Stack } from 'expo-router';
import { stackOptions } from '@/components/stack';
import { usePalette } from '@/theme';

export default function Layout() {
  const p = usePalette();
  return <Stack screenOptions={stackOptions(p)} />;
}
