/**
 * The app's small set of building blocks, styled with the console's tokens
 * (src/theme). Screens compose these instead of styling raw views.
 */
import { Ionicons } from '@expo/vector-icons';
import type { ComponentProps, ReactNode } from 'react';
import {
  ActivityIndicator,
  Pressable,
  Text as RNText,
  TextInput,
  View,
  type StyleProp,
  type TextInputProps,
  type TextStyle,
  type ViewStyle,
} from 'react-native';
import { useT } from '@/i18n';
import { ApiError, NetworkError } from '@/lib/api';
import { radius, space, usePalette, type Palette } from '@/theme';

type Tone = 'default' | 'muted' | 'accent' | 'danger' | 'warn' | 'info' | 'success';

function toneColor(p: Palette, tone: Tone): string {
  switch (tone) {
    case 'muted':
      return p.muted;
    case 'accent':
      return p.accentInk;
    case 'danger':
      return p.danger;
    case 'warn':
      return p.warn;
    case 'info':
      return p.info;
    case 'success':
      return p.success;
    default:
      return p.foreground;
  }
}

const SIZES = {
  xs: { fontSize: 11, lineHeight: 15 },
  sm: { fontSize: 13, lineHeight: 18 },
  md: { fontSize: 15, lineHeight: 21 },
  lg: { fontSize: 18, lineHeight: 24 },
  xl: { fontSize: 24, lineHeight: 30 },
  xxl: { fontSize: 30, lineHeight: 36 },
} as const;

export function Text({
  children,
  size = 'md',
  tone = 'default',
  weight = 'regular',
  style,
  numberOfLines,
  mono,
  selectable,
}: {
  children: ReactNode;
  size?: keyof typeof SIZES;
  tone?: Tone;
  weight?: 'regular' | 'medium' | 'semibold' | 'bold';
  style?: StyleProp<TextStyle>;
  numberOfLines?: number;
  mono?: boolean;
  selectable?: boolean;
}) {
  const p = usePalette();
  const fontWeight = weight === 'bold' ? '700' : weight === 'semibold' ? '600' : weight === 'medium' ? '500' : '400';
  return (
    <RNText
      numberOfLines={numberOfLines}
      selectable={selectable}
      style={[SIZES[size], { color: toneColor(p, tone), fontWeight, fontVariant: ['tabular-nums'] }, mono && { fontFamily: 'monospace', fontSize: SIZES[size].fontSize - 1 }, style]}>
      {children}
    </RNText>
  );
}

/** Small uppercase label above a value. */
export function Eyebrow({ children, style }: { children: ReactNode; style?: StyleProp<TextStyle> }) {
  const p = usePalette();
  return <RNText style={[{ fontSize: 11, lineHeight: 15, letterSpacing: 0.6, textTransform: 'uppercase', color: p.muted, fontWeight: '500' }, style]}>{children}</RNText>;
}

export function Card({ children, style, onPress, accessibilityLabel }: { children: ReactNode; style?: StyleProp<ViewStyle>; onPress?: () => void; accessibilityLabel?: string }) {
  const p = usePalette();
  const base: ViewStyle = { backgroundColor: p.surface, borderColor: p.border, borderWidth: 1, borderRadius: radius.lg, padding: space.lg };
  if (!onPress) return <View style={[base, style]}>{children}</View>;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      onPress={onPress}
      style={({ pressed }) => [base, pressed && { backgroundColor: p.surface2 }, style]}>
      {children}
    </Pressable>
  );
}

export function Badge({ children, tone = 'default' }: { children: ReactNode; tone?: Tone }) {
  const p = usePalette();
  const color = tone === 'default' ? p.muted : toneColor(p, tone);
  return (
    <View style={{ borderColor: color, borderWidth: 1, borderRadius: 6, paddingHorizontal: 7, paddingVertical: 2, alignSelf: 'flex-start' }}>
      <RNText style={{ color, fontSize: 11, lineHeight: 15, fontWeight: '600' }}>{children}</RNText>
    </View>
  );
}

type IconName = ComponentProps<typeof Ionicons>['name'];

export function Button({
  label,
  onPress,
  variant = 'primary',
  disabled,
  busy,
  icon,
  style,
}: {
  label: string;
  onPress: () => void;
  variant?: 'primary' | 'danger' | 'secondary' | 'ghost';
  disabled?: boolean;
  busy?: boolean;
  icon?: IconName;
  style?: StyleProp<ViewStyle>;
}) {
  const p = usePalette();
  const colors = {
    primary: { bg: p.accent, fg: p.accentForeground, border: p.accent },
    danger: { bg: 'transparent', fg: p.danger, border: p.danger },
    secondary: { bg: p.surface2, fg: p.foreground, border: p.border },
    ghost: { bg: 'transparent', fg: p.foreground, border: 'transparent' },
  }[variant];
  const off = disabled || busy;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled: off, busy }}
      disabled={off}
      onPress={onPress}
      style={({ pressed }) => [
        {
          minHeight: 48,
          borderRadius: radius.md,
          borderWidth: 1,
          borderColor: colors.border,
          backgroundColor: colors.bg,
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'center',
          gap: space.sm,
          paddingHorizontal: space.lg,
          opacity: off ? 0.5 : pressed ? 0.8 : 1,
        },
        style,
      ]}>
      {busy ? <ActivityIndicator color={colors.fg} /> : icon ? <Ionicons name={icon} size={18} color={colors.fg} /> : null}
      <RNText style={{ color: colors.fg, fontSize: 15, fontWeight: '600' }}>{label}</RNText>
    </Pressable>
  );
}

export function Input(props: TextInputProps & { label?: string }) {
  const p = usePalette();
  const { label, style, ...rest } = props;
  return (
    <View style={{ gap: 6 }}>
      {label ? <Eyebrow>{label}</Eyebrow> : null}
      <TextInput
        placeholderTextColor={p.muted}
        {...rest}
        style={[
          { minHeight: 48, borderRadius: radius.md, borderWidth: 1, borderColor: p.borderStrong, backgroundColor: p.surface, color: p.foreground, paddingHorizontal: space.md, fontSize: 16 },
          rest.multiline && { minHeight: 80, paddingTop: 12, textAlignVertical: 'top' },
          style,
        ]}
      />
    </View>
  );
}

export function errorMessage(error: unknown, t: ReturnType<typeof useT>['t']): string {
  if (error instanceof NetworkError) return t('common.offline', { host: error.message });
  if (error instanceof ApiError) return error.message;
  return error instanceof Error ? error.message : String(error);
}

export function ErrorState({ error, onRetry }: { error: unknown; onRetry?: () => void }) {
  const { t } = useT();
  return (
    <Card style={{ gap: space.md }}>
      <Text tone="danger">{errorMessage(error, t)}</Text>
      {onRetry ? <Button label={t('common.retry')} variant="secondary" onPress={onRetry} /> : null}
    </Card>
  );
}

export function EmptyState({ icon, title, hint }: { icon: IconName; title: string; hint?: string }) {
  const p = usePalette();
  return (
    <View style={{ alignItems: 'center', paddingVertical: 48, paddingHorizontal: space.xl, gap: space.md }}>
      <View style={{ width: 56, height: 56, borderRadius: 28, backgroundColor: p.surface2, alignItems: 'center', justifyContent: 'center' }}>
        <Ionicons name={icon} size={26} color={p.muted} />
      </View>
      <Text weight="semibold" style={{ textAlign: 'center' }}>
        {title}
      </Text>
      {hint ? (
        <Text size="sm" tone="muted" style={{ textAlign: 'center' }}>
          {hint}
        </Text>
      ) : null}
    </View>
  );
}

export function Loading() {
  const p = usePalette();
  return (
    <View style={{ paddingVertical: 48, alignItems: 'center' }}>
      <ActivityIndicator color={p.accentInk} />
    </View>
  );
}

/** A tappable row with a chevron, for lists of links. */
export function NavRow({ title, hint, icon, onPress, right }: { title: string; hint?: string; icon?: IconName; onPress: () => void; right?: ReactNode }) {
  const p = usePalette();
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: space.md, paddingVertical: space.md, minHeight: 56, opacity: pressed ? 0.7 : 1 })}>
      {icon ? (
        <View style={{ width: 36, height: 36, borderRadius: radius.sm, backgroundColor: p.surface2, alignItems: 'center', justifyContent: 'center' }}>
          <Ionicons name={icon} size={18} color={p.accentInk} />
        </View>
      ) : null}
      <View style={{ flex: 1, gap: 2 }}>
        <Text weight="medium">{title}</Text>
        {hint ? (
          <Text size="sm" tone="muted">
            {hint}
          </Text>
        ) : null}
      </View>
      {right}
      <Ionicons name="chevron-forward" size={18} color={p.muted} />
    </Pressable>
  );
}

export function Divider() {
  const p = usePalette();
  return <View style={{ height: 1, backgroundColor: p.border }} />;
}

/** Choice between a few options (language). */
export function Segmented<T extends string>({ value, options, onChange }: { value: T; options: { value: T; label: string }[]; onChange: (value: T) => void }) {
  const p = usePalette();
  return (
    <View style={{ flexDirection: 'row', backgroundColor: p.surface2, borderRadius: radius.md, padding: 3, borderWidth: 1, borderColor: p.border }}>
      {options.map((option) => {
        const on = option.value === value;
        return (
          <Pressable
            key={option.value}
            accessibilityRole="button"
            accessibilityState={{ selected: on }}
            onPress={() => onChange(option.value)}
            style={{ flex: 1, minHeight: 40, alignItems: 'center', justifyContent: 'center', borderRadius: radius.sm, backgroundColor: on ? p.surface : 'transparent' }}>
            <RNText style={{ color: on ? p.foreground : p.muted, fontWeight: on ? '600' : '400', fontSize: 14 }}>{option.label}</RNText>
          </Pressable>
        );
      })}
    </View>
  );
}
