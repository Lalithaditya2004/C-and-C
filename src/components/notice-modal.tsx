import type { ReactNode } from 'react';
import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import { X } from 'lucide-react-native';

import { colors, fonts } from '@/theme';

type NoticeAction = {
  label: string;
  onPress: () => void;
  disabled?: boolean;
  tone?: 'primary' | 'danger' | 'light';
};

type NoticeModalProps = {
  visible: boolean;
  eyebrow: string;
  title: string;
  body: string;
  icon: ReactNode;
  iconBackground?: string;
  primary: NoticeAction;
  secondary?: NoticeAction;
  children?: ReactNode;
  onRequestClose?: () => void;
};

export function NoticeModal({
  visible,
  eyebrow,
  title,
  body,
  icon,
  iconBackground = '#EDE9FE',
  primary,
  secondary,
  children,
  onRequestClose,
}: NoticeModalProps) {
  return (
    <Modal visible={visible} transparent statusBarTranslucent animationType="fade" onRequestClose={onRequestClose ?? secondary?.onPress ?? primary.onPress}>
      <View style={styles.backdrop}>
        <View style={styles.card}>
          {/* Close Button added here */}
          {onRequestClose ? (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Close modal"
              onPress={onRequestClose}
              style={({ pressed }) => [styles.closeButton, pressed && styles.pressed]}
            >
              <X size={22} color={colors.muted} />
            </Pressable>
          ) : null}

          <View style={[styles.icon, { backgroundColor: iconBackground }]}>{icon}</View>
          <Text style={styles.eyebrow}>{eyebrow}</Text>
          <Text style={styles.title}>{title}</Text>
          <Text style={styles.body}>{body}</Text>
          {children}
          <Pressable
            accessibilityRole="button"
            accessibilityState={{ disabled: primary.disabled }}
            disabled={primary.disabled}
            onPress={primary.onPress}
            style={({ pressed }) => [
              styles.button,
              primary.tone === 'danger' && styles.dangerButton,
              primary.tone === 'light' && styles.lightButton,
              primary.disabled && styles.disabled,
              pressed && styles.pressed,
            ]}
          >
            <Text style={[styles.buttonText, primary.tone === 'light' && styles.lightButtonText]}>{primary.label}</Text>
          </Pressable>
          {secondary ? (
            <Pressable accessibilityRole="button" onPress={secondary.onPress} style={({ pressed }) => [styles.secondary, pressed && styles.pressed]}>
              <Text style={styles.secondaryText}>{secondary.label}</Text>
            </Pressable>
          ) : null}
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 22, backgroundColor: 'rgba(15,23,42,0.76)' },
  card: { width: '100%', maxWidth: 390, alignItems: 'center', padding: 25, borderRadius: 32, borderCurve: 'continuous', backgroundColor: colors.surface, boxShadow: '0 30px 72px rgba(0,0,0,0.34)' },
  closeButton: { position: 'absolute', top: 18, right: 18, zIndex: 10, padding: 6, borderRadius: 16 },
  icon: { width: 66, height: 66, borderRadius: 23, alignItems: 'center', justifyContent: 'center' },
  eyebrow: { color: colors.purple, fontFamily: fonts.bold, fontSize: 9, letterSpacing: 1.5, paddingTop: 16 },
  title: { color: colors.ink, fontFamily: fonts.bold, fontSize: 25, lineHeight: 30, letterSpacing: -0.7, textAlign: 'center', paddingTop: 5 },
  body: { color: colors.muted, fontFamily: fonts.regular, fontSize: 12, lineHeight: 18, textAlign: 'center', paddingHorizontal: 5, paddingTop: 8 },
  button: { width: '100%', minHeight: 54, borderRadius: 19, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.purple, marginTop: 21 },
  dangerButton: { backgroundColor: colors.danger },
  lightButton: { backgroundColor: '#EDE9FE' },
  buttonText: { color: colors.white, fontFamily: fonts.bold, fontSize: 9, letterSpacing: 1 },
  lightButtonText: { color: colors.purple },
  secondary: { paddingHorizontal: 18, paddingTop: 16, paddingBottom: 4 },
  secondaryText: { color: colors.muted, fontFamily: fonts.bold, fontSize: 8, letterSpacing: 1 },
  disabled: { opacity: 0.42 },
  pressed: { opacity: 0.8, transform: [{ scale: 0.99 }] },
});