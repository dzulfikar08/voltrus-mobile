import { Ionicons } from '@expo/vector-icons';
import { useQuery } from '@tanstack/react-query';
import { Tabs } from 'expo-router';
import { useT } from '@/i18n';
import { api, type ListResponse } from '@/lib/api';
import { usePalette } from '@/theme';

/** One tab per area; each tab is its own stack so more screens can be added under it later. */
export default function TabsLayout() {
  const { t } = useT();
  const p = usePalette();
  const pending = useQuery({
    queryKey: ['proposals', 'pending-count'],
    queryFn: ({ signal }) => api<ListResponse<unknown>>('/api/proposals?status=pending&limit=1&with_total=1', { signal }),
    refetchInterval: 60_000,
  });
  const count = pending.data?.total ?? 0;
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: p.accentInk,
        tabBarInactiveTintColor: p.muted,
        tabBarStyle: { backgroundColor: p.surface, borderTopColor: p.border },
        tabBarLabelStyle: { fontSize: 11, fontWeight: '500' },
      }}>
      <Tabs.Screen
        name="approvals"
        options={{
          title: t('tab.approvals'),
          tabBarBadge: count > 0 ? (count > 99 ? '99+' : count) : undefined,
          tabBarBadgeStyle: { backgroundColor: p.warn, color: '#1a1206', fontSize: 11 },
          tabBarIcon: ({ color, size }) => <Ionicons name="checkmark-done-outline" size={size} color={color as string} />,
        }}
      />
      <Tabs.Screen name="reports" options={{ title: t('tab.reports'), tabBarIcon: ({ color, size }) => <Ionicons name="bar-chart-outline" size={size} color={color as string} /> }} />
      <Tabs.Screen name="assistant" options={{ title: t('tab.assistant'), tabBarIcon: ({ color, size }) => <Ionicons name="chatbubbles-outline" size={size} color={color as string} /> }} />
      <Tabs.Screen name="account" options={{ title: t('tab.account'), tabBarIcon: ({ color, size }) => <Ionicons name="person-circle-outline" size={size} color={color as string} /> }} />
    </Tabs>
  );
}
