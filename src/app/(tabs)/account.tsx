import { useQuery, useQueryClient } from '@tanstack/react-query';
import Constants from 'expo-constants';
import { useState } from 'react';
import { Linking, ScrollView, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Button, Card, Divider, Eyebrow, Segmented, Text } from '@/components/ui';
import { setLang, useT, type Lang } from '@/i18n';
import { api, signOutRemote } from '@/lib/api';
import { companyLabel } from '@/lib/host';
import { registerForPush, unregisterPush } from '@/lib/push';
import { getSession, setSession, useSession } from '@/lib/session';
import { space, usePalette } from '@/theme';

interface WhoAmI {
  role?: string;
  tenant?: string;
}

export default function AccountScreen() {
  const { t, lang } = useT();
  const p = usePalette();
  const session = useSession();
  const who = useQuery({ queryKey: ['whoami'], queryFn: ({ signal }) => api<WhoAmI>('/api/whoami', { signal }), staleTime: 300_000 });
  const queryClient = useQueryClient();
  // Re-checked when the app returns to the front: the person may have changed the permission in the phone's settings.
  const pushKey = ['push', session?.token, lang];
  const pushQuery = useQuery({ queryKey: pushKey, queryFn: () => registerForPush(getSession()!, lang, false), enabled: session !== null, staleTime: 0 });
  const push = pushQuery.data ?? null;
  const enablePush = async () => {
    const current = getSession();
    if (current) queryClient.setQueryData(pushKey, await registerForPush(current, lang, true));
  };
  const [busy, setBusy] = useState(false);

  const signOut = async () => {
    const current = getSession();
    if (!current) return;
    setBusy(true);
    await unregisterPush();
    await signOutRemote(current);
    setSession(null);
  };

  if (!session) return null;
  const role = who.data?.role;
  const roleLabel = role === 'admin' || role === 'ops' || role === 'viewer' || role === 'agent' ? t(`acct.role.${role}`) : (role ?? '');

  return (
    <SafeAreaView edges={['top']} style={{ flex: 1, backgroundColor: p.background }}>
      <ScrollView contentContainerStyle={{ padding: space.lg, gap: space.lg }}>
        <Text size="xl" weight="semibold">
          {t('acct.title')}
        </Text>
        <Card style={{ gap: space.md }}>
          <Row label={t('acct.company')} value={companyLabel(session.origin)} hint={companyLabel(session.origin) === session.origin.replace(/^https?:\/\//, '') ? undefined : session.origin.replace(/^https?:\/\//, '')} />
          <Divider />
          <Row label={t('acct.user')} value={session.user.name || session.user.username || session.user.email} hint={session.user.email} />
          {roleLabel ? (
            <>
              <Divider />
              <Row label={t('acct.role')} value={roleLabel} />
            </>
          ) : null}
        </Card>

        <Card style={{ gap: space.md }}>
          <Eyebrow>{t('acct.notifications')}</Eyebrow>
          <Text size="sm" tone={push?.state === 'on' ? 'success' : push?.state === 'error' || push?.state === 'denied' ? 'warn' : 'muted'}>
            {push === null
              ? t('common.loading')
              : push.state === 'on'
                ? t('acct.push.on')
                : push.state === 'denied'
                  ? t('acct.push.denied')
                  : push.state === 'unavailable'
                    ? t('acct.push.unavailable')
                    : push.state === 'not-configured'
                      ? t('acct.push.notConfigured')
                      : push.state === 'not-approver'
                        ? t('acct.push.notApprover')
                        : t('acct.push.error', { message: push.message ?? '' })}
          </Text>
          {push?.state === 'denied' ? <Button label={t('acct.openSettings')} variant="secondary" onPress={() => void Linking.openSettings()} /> : null}
          {push?.state === 'error' ? <Button label={t('acct.push.enable')} variant="secondary" onPress={() => void enablePush()} /> : null}
        </Card>

        <Card style={{ gap: space.md }}>
          <Eyebrow>{t('acct.language')}</Eyebrow>
          <Segmented<Lang>
            value={lang}
            onChange={setLang}
            options={[
              { value: 'id', label: 'Bahasa Indonesia' },
              { value: 'en', label: 'English' },
            ]}
          />
        </Card>

        <Button label={t('acct.signOut')} variant="danger" icon="log-out-outline" busy={busy} onPress={() => void signOut()} />
        <Text size="xs" tone="muted" style={{ textAlign: 'center' }}>
          {t('acct.version', { version: Constants.expoConfig?.version ?? '' })}
        </Text>
      </ScrollView>
    </SafeAreaView>
  );
}

function Row({ label, value, hint }: { label: string; value: string; hint?: string }) {
  return (
    <View style={{ gap: 2 }}>
      <Eyebrow>{label}</Eyebrow>
      <Text weight="medium">{value}</Text>
      {hint ? (
        <Text size="xs" tone="muted">
          {hint}
        </Text>
      ) : null}
    </View>
  );
}
