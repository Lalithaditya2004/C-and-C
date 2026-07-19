import { StyleSheet, Text, View } from 'react-native';

import { colors, fonts } from '@/theme';

export function SectionHeading({ eyebrow, title, body }: { eyebrow: string; title: string; body?: string }) {
  return (
    <View style={styles.wrap}>
      <Text style={styles.eyebrow}>{eyebrow}</Text>
      <Text style={styles.title}>{title}</Text>
      {body ? <Text style={styles.body}>{body}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: 4 },
  eyebrow: { color: colors.purple, fontFamily: fonts.bold, fontSize: 9, letterSpacing: 1.8 },
  title: { color: colors.ink, fontFamily: fonts.bold, fontSize: 32, letterSpacing: -1.1 },
  body: { color: colors.muted, fontFamily: fonts.regular, fontSize: 13, lineHeight: 19, maxWidth: 330 },
});
