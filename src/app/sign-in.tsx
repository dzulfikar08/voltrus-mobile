import { Ionicons } from '@expo/vector-icons';
import { useState } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { BrandMark } from '@/components/BrandMark';
import { Button, Card, Input, Segmented, Text, errorMessage } from '@/components/ui';
import { setLang, useT, type Lang } from '@/i18n';
import { ApiError, probeCompany, signIn } from '@/lib/api';
import { companyLabel, companyOrigin } from '@/lib/host';
import { lastCompany, setSession } from '@/lib/session';
import { space, usePalette } from '@/theme';

/**
 * Two steps: which company (its own host, checked through /healthz), then
 * the person's own username or email and password on that host.
 */
export default function SignInScreen() {
  const { t, lang } = useT();
  const p = usePalette();
  const remembered = lastCompany();
  const [companyInput, setCompanyInput] = useState(remembered ? companyLabel(remembered) : '');
  const [origin, setOrigin] = useState<string | null>(null);
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);

  const checkCompany = async () => {
    setProblem(null);
    const candidate = companyOrigin(companyInput);
    if (!candidate) return setProblem(t('signin.companyInvalid'));
    setBusy(true);
    const found = await probeCompany(candidate);
    setBusy(false);
    if (!found) return setProblem(t('signin.companyNotFound', { host: candidate.replace(/^https?:\/\//, '') }));
    setOrigin(candidate);
  };

  const submit = async () => {
    if (!origin) return;
    setProblem(null);
    setBusy(true);
    try {
      setSession(await signIn(origin, identifier.trim(), password));
    } catch (error) {
      if (error instanceof ApiError && error.status === 401) setProblem(t('signin.failed'));
      else if (error instanceof ApiError && error.status === 429) setProblem(t('signin.tooMany'));
      else setProblem(errorMessage(error, t));
      setBusy(false);
    }
  };

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: p.background }}>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView contentContainerStyle={{ flexGrow: 1, justifyContent: 'center', padding: space.xl, gap: space.xl }} keyboardShouldPersistTaps="handled">
          <View style={{ alignItems: 'flex-start', gap: space.lg }}>
            <BrandMark size={52} color={p.dark ? undefined : p.foreground} hole={p.background} />
            <Text size="xl" weight="semibold">
              {t('signin.title')}
            </Text>
          </View>

          {origin === null ? (
            <View style={{ gap: space.lg }}>
              <Text weight="medium">{t('signin.companyStep')}</Text>
              <Input
                label={t('signin.company')}
                placeholder={t('signin.companyPlaceholder')}
                value={companyInput}
                onChangeText={setCompanyInput}
                autoCapitalize="none"
                autoCorrect={false}
                keyboardType="url"
                returnKeyType="next"
                onSubmitEditing={() => void checkCompany()}
                autoFocus={!remembered}
              />
              <Text size="sm" tone="muted">
                {t('signin.companyHint')}
              </Text>
              {problem ? <Text tone="danger">{problem}</Text> : null}
              <Button label={t('signin.continue')} onPress={() => void checkCompany()} busy={busy} disabled={companyInput.trim() === ''} />
            </View>
          ) : (
            <View style={{ gap: space.lg }}>
              <Card style={{ flexDirection: 'row', alignItems: 'center', gap: space.md, paddingVertical: space.md }}>
                <Ionicons name="business-outline" size={20} color={p.accentInk} />
                <View style={{ flex: 1 }}>
                  <Text weight="semibold">{companyLabel(origin)}</Text>
                  {companyLabel(origin) !== origin.replace(/^https?:\/\//, '') ? (
                    <Text size="xs" tone="muted" numberOfLines={1}>
                      {origin.replace(/^https?:\/\//, '')}
                    </Text>
                  ) : null}
                </View>
                <Pressable accessibilityRole="button" hitSlop={12} onPress={() => { setOrigin(null); setProblem(null); }}>
                  <Text tone="accent" weight="medium">
                    {t('signin.change')}
                  </Text>
                </Pressable>
              </Card>
              <Input
                label={t('signin.identifier')}
                value={identifier}
                onChangeText={setIdentifier}
                autoCapitalize="none"
                autoCorrect={false}
                autoComplete="username"
                textContentType="username"
                returnKeyType="next"
                autoFocus
              />
              <Input
                label={t('signin.password')}
                value={password}
                onChangeText={setPassword}
                secureTextEntry
                autoComplete="current-password"
                textContentType="password"
                returnKeyType="go"
                onSubmitEditing={() => void submit()}
              />
              {problem ? <Text tone="danger">{problem}</Text> : null}
              <Button label={t('signin.submit')} onPress={() => void submit()} busy={busy} disabled={identifier.trim() === '' || password === ''} />
            </View>
          )}

          <Segmented<Lang>
            value={lang}
            onChange={setLang}
            options={[
              { value: 'id', label: 'Bahasa Indonesia' },
              { value: 'en', label: 'English' },
            ]}
          />
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
