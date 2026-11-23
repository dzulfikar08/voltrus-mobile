import { QueryClient, QueryClientProvider, focusManager, onlineManager } from '@tanstack/react-query';
import * as Network from 'expo-network';
import * as Notifications from 'expo-notifications';
import { Stack, router } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import * as SystemUI from 'expo-system-ui';
import { useEffect } from 'react';
import { AppState } from 'react-native';
import { useT } from '@/i18n';
import { ApiError } from '@/lib/api';
import { ensureChannel, proposalIdOf, registerForPush } from '@/lib/push';
import { useSession } from '@/lib/session';
import { usePalette } from '@/theme';

void SplashScreen.preventAutoHideAsync().catch(() => {});

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 30_000,
      retry: (count, error) => !(error instanceof ApiError && error.status < 500) && count < 2,
    },
  },
});

// Refetch when the app comes back to the front, like a browser tab regaining focus.
focusManager.setEventListener((setFocused) => {
  const subscription = AppState.addEventListener('change', (state) => setFocused(state === 'active'));
  return () => subscription.remove();
});
onlineManager.setEventListener((setOnline) => {
  const subscription = Network.addNetworkStateListener((state) => setOnline(state.isConnected !== false));
  return () => subscription.remove();
});

/** Opens the proposal a tapped notification points at, also when the tap launched the app. */
function useNotificationRouting(signedIn: boolean) {
  const lastResponse = Notifications.useLastNotificationResponse();
  useEffect(() => {
    if (!signedIn) return;
    const id = proposalIdOf(lastResponse);
    if (!id) return;
    // Pushes that arrived while the app was in the background left the list and badge stale.
    void queryClient.invalidateQueries({ queryKey: ['proposals'] });
    router.push({ pathname: '/approvals/[id]', params: { id } });
  }, [lastResponse, signedIn]);
  useEffect(() => {
    // A new proposal arrived while the app is open: the list is stale.
    const subscription = Notifications.addNotificationReceivedListener(() => void queryClient.invalidateQueries({ queryKey: ['proposals'] }));
    return () => subscription.remove();
  }, []);
}

/** Once signed in, register this phone for pushes (asks for permission the first time). */
function usePushRegistration() {
  const session = useSession();
  const { t, lang } = useT();
  useEffect(() => {
    void ensureChannel(t('notify.channel')).catch(() => undefined);
    if (session) void registerForPush(session, lang, true);
    // Re-register when the language changes so the server words pushes in it.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [session?.token, lang]);
}

export default function RootLayout() {
  const session = useSession();
  const p = usePalette();
  useNotificationRouting(session !== null);
  usePushRegistration();

  useEffect(() => {
    void SystemUI.setBackgroundColorAsync(p.background);
    void SplashScreen.hideAsync().catch(() => {});
  }, [p.background]);

  useEffect(() => {
    // Signing out (or a dead session) must not leave another person's data in the cache.
    if (!session) queryClient.clear();
  }, [session]);

  return (
    <QueryClientProvider client={queryClient}>
      <StatusBar style={p.dark ? 'light' : 'dark'} />
      <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: p.background } }}>
        <Stack.Protected guard={session !== null}>
          <Stack.Screen name="(tabs)" />
        </Stack.Protected>
        <Stack.Protected guard={session === null}>
          <Stack.Screen name="sign-in" />
        </Stack.Protected>
      </Stack>
    </QueryClientProvider>
  );
}
