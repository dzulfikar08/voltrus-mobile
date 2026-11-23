/**
 * Push notifications: ask permission, get this phone's Expo push token, and
 * register it with the company (POST /api/me/push-devices, src/push.ts on the
 * server). The server pushes when a proposal starts waiting; tapping the
 * notification opens that proposal.
 */
import Constants, { ExecutionEnvironment } from 'expo-constants';
import * as Device from 'expo-device';
import * as Notifications from 'expo-notifications';
import { AndroidImportance } from 'expo-notifications';
import { Platform } from 'react-native';
import { api } from './api';
import type { Session } from './session';

export type PushState = 'on' | 'denied' | 'unavailable' | 'not-configured' | 'not-approver' | 'error';

let registeredToken: string | null = null;

Notifications.setNotificationHandler({
  handleNotification: async () => ({ shouldShowBanner: true, shouldShowList: true, shouldPlaySound: true, shouldSetBadge: false }),
});

function projectId(): string | undefined {
  const extra = Constants.expoConfig?.extra as { eas?: { projectId?: string } } | undefined;
  return extra?.eas?.projectId ?? Constants.easConfig?.projectId;
}

/** Expo Go has no remote push on Android (SDK 53+); a development or store build does. */
const inExpoGo = Constants.executionEnvironment === ExecutionEnvironment.StoreClient;

export async function ensureChannel(channelName: string): Promise<void> {
  if (Platform.OS !== 'android' || inExpoGo) return;
  await Notifications.setNotificationChannelAsync('approvals', {
    name: channelName,
    importance: AndroidImportance.HIGH,
    vibrationPattern: [0, 200, 120, 200],
    lightColor: '#00A34F',
  });
}

/**
 * Registers this phone for the signed-in person. `ask` shows the permission
 * prompt when it has not been answered yet; without it a refused or
 * unanswered permission just reports its state.
 */
export async function registerForPush(session: Session, lang: 'en' | 'id', ask: boolean): Promise<{ state: PushState; message?: string }> {
  if (session.user.role !== 'OPS') return { state: 'not-approver' };
  // The iOS simulator gets no push token; an Android emulator with Google APIs does.
  if ((Platform.OS === 'ios' && !Device.isDevice) || inExpoGo) return { state: 'unavailable' };
  const id = projectId();
  if (!id) return { state: 'not-configured' };
  try {
    let permission = await Notifications.getPermissionsAsync();
    if (!permission.granted && permission.canAskAgain && ask) permission = await Notifications.requestPermissionsAsync();
    if (!permission.granted) return { state: 'denied' };
    const token = (await Notifications.getExpoPushTokenAsync({ projectId: id })).data;
    await api('/api/me/push-devices', { method: 'POST', body: { token, platform: Platform.OS === 'ios' ? 'ios' : 'android', lang } });
    registeredToken = token;
    return { state: 'on' };
  } catch (error) {
    return { state: 'error', message: error instanceof Error ? error.message : String(error) };
  }
}

/** Before sign-out: this phone stops hearing about the company. */
export async function unregisterPush(): Promise<void> {
  if (!registeredToken) return;
  const token = registeredToken;
  registeredToken = null;
  await api(`/api/me/push-devices?token=${encodeURIComponent(token)}`, { method: 'DELETE' }).catch(() => undefined);
}

/** The proposal a notification points at, if any. */
export function proposalIdOf(response: Notifications.NotificationResponse | null | undefined): string | null {
  const data = response?.notification.request.content.data as Record<string, unknown> | undefined;
  return data?.['type'] === 'proposal' && typeof data['proposalId'] === 'string' ? data['proposalId'] : null;
}
