import {
  ActivityIndicator,
  Image,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { colors } from '@/theme/colors';

export const Screen = ({ children, style }) => (
  <View style={[styles.screen, style]}>{children}</View>
);

export const Card = ({ children, style }) => (
  <View style={[styles.card, style]}>{children}</View>
);

export const Title = ({ children, style }) => (
  <Text style={[styles.title, style]}>{children}</Text>
);

export const Subtitle = ({ children, style }) => (
  <Text style={[styles.subtitle, style]}>{children}</Text>
);

export const Muted = ({ children, style }) => (
  <Text style={[styles.muted, style]}>{children}</Text>
);

export const Button = ({
  title,
  onPress,
  variant = 'primary',
  loading = false,
  disabled = false,
  style,
}) => {
  const isOutline = variant === 'outline';
  const isDanger = variant === 'danger';
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled || loading}
      style={({ pressed }) => [
        styles.btn,
        isOutline && styles.btnOutline,
        isDanger && styles.btnDanger,
        (disabled || loading) && { opacity: 0.55 },
        pressed && { opacity: 0.85 },
        style,
      ]}
    >
      {loading ? (
        <ActivityIndicator color={isOutline ? colors.primary : '#fff'} />
      ) : (
        <Text
          style={[
            styles.btnText,
            isOutline && { color: colors.primary },
            isDanger && { color: '#fff' },
          ]}
        >
          {title}
        </Text>
      )}
    </Pressable>
  );
};

export const Input = ({ style, ...props }) => (
  <TextInput
    placeholderTextColor={colors.muted}
    style={[styles.input, style]}
    {...props}
  />
);

export const Badge = ({ label, tone = 'neutral' }) => {
  const map = {
    success: { bg: '#ecfdf5', fg: '#047857' },
    danger: { bg: '#fff1f2', fg: '#be123c' },
    warning: { bg: '#fffbeb', fg: '#b45309' },
    info: { bg: '#eff6ff', fg: '#1d4ed8' },
    neutral: { bg: '#f1f5f9', fg: '#475569' },
  };
  const t = map[tone] || map.neutral;
  return (
    <View style={[styles.badge, { backgroundColor: t.bg }]}>
      <Text style={[styles.badgeText, { color: t.fg }]}>{String(label || '').replace(/_/g, ' ')}</Text>
    </View>
  );
};

export const ProductImage = ({ uri, style }) => {
  if (!uri || String(uri).startsWith('data:image/svg')) {
    return <View style={[styles.imgFallback, style]} />;
  }
  return <Image source={{ uri }} style={[styles.img, style]} resizeMode="cover" />;
};

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.bg },
  card: {
    backgroundColor: colors.card,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 14,
  },
  title: { fontSize: 22, fontWeight: '700', color: colors.text },
  subtitle: { fontSize: 14, fontWeight: '600', color: colors.text },
  muted: { fontSize: 12, color: colors.muted, lineHeight: 18 },
  btn: {
    height: 44,
    borderRadius: 10,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 14,
  },
  btnOutline: {
    backgroundColor: '#fff',
    borderWidth: 1,
    borderColor: colors.border,
  },
  btnDanger: { backgroundColor: colors.danger },
  btnText: { color: '#fff', fontWeight: '700', fontSize: 14 },
  input: {
    height: 44,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 10,
    paddingHorizontal: 12,
    backgroundColor: '#fff',
    color: colors.text,
    fontSize: 14,
  },
  badge: {
    alignSelf: 'flex-start',
    borderRadius: 999,
    paddingHorizontal: 8,
    paddingVertical: 3,
  },
  badgeText: { fontSize: 11, fontWeight: '600' },
  img: { width: 72, height: 72, borderRadius: 10, backgroundColor: '#e2e8f0' },
  imgFallback: { width: 72, height: 72, borderRadius: 10, backgroundColor: '#e2e8f0' },
});
