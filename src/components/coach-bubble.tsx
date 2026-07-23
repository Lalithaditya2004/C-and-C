import { Sparkles } from 'lucide-react-native';
import { Pressable, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import Animated, { FadeInDown, FadeOutUp } from 'react-native-reanimated';
import { colors, fonts } from '@/theme';

export type TooltipPosition = { x: number; y: number; width: number; height: number };

interface CoachBubbleProps {
  title: string;
  body: string;
  action?: string;
  onAction?: () => void;
  target?: TooltipPosition | null;
  position?: 'top' | 'bottom'; // Force bubble above or below the target
  inline?: boolean;
  pointer?: 'up' | 'down' | 'none';
  pointerAlign?: 'left' | 'center' | 'right';
}

export function CoachBubble({ title, body, action, onAction, target, position = 'bottom', inline = false, pointer = 'none', pointerAlign = 'center' }: CoachBubbleProps) {
  const { width: screenWidth } = useWindowDimensions();

  if (inline) {
    const pointerStyle = pointerAlign === 'left' ? styles.pointerLeft : pointerAlign === 'right' ? styles.pointerRight : styles.pointerCenter;
    return (
      <Animated.View entering={FadeInDown.duration(180)} exiting={FadeOutUp.duration(120)} style={styles.inlineWrapper}>
        {pointer === 'up' ? <View style={[styles.arrow, styles.arrowUp, pointerStyle]} /> : null}
        <View style={styles.container}>
          <BubbleContent title={title} body={body} action={action} onAction={onAction} />
        </View>
        {pointer === 'down' ? <View style={[styles.arrow, styles.arrowDown, pointerStyle]} /> : null}
      </Animated.View>
    );
  }

  // If no target is provided, render it centered as a fallback
  if (!target) {
    return (
      <View style={[styles.container, styles.fallbackPosition]}>
        <BubbleContent title={title} body={body} action={action} onAction={onAction} />
      </View>
    );
  }

  // Calculate position logic
  const pointerSize = 10;
  const margin = 16;
  const targetCenterX = target.x + target.width / 2;
  
  // Keep bubble within horizontal screen bounds
  let bubbleLeft = targetCenterX - 150; // assuming ~300px max width
  if (bubbleLeft < margin) bubbleLeft = margin;
  if (bubbleLeft + 300 > screenWidth - margin) bubbleLeft = screenWidth - 300 - margin;

  // Determine vertical placement
  const isTop = position === 'top';
  const topPos = isTop ? target.y - 100 - pointerSize : target.y + target.height + pointerSize;

  return (
    <View style={[styles.absoluteWrapper, { top: topPos, left: bubbleLeft }]}>
      {isTop ? null : <View style={[styles.arrow, styles.arrowUp, { left: targetCenterX - bubbleLeft - pointerSize }]} />}
      <View style={styles.container}>
        <BubbleContent title={title} body={body} action={action} onAction={onAction} />
      </View>
      {isTop ? <View style={[styles.arrow, styles.arrowDown, { left: targetCenterX - bubbleLeft - pointerSize }]} /> : null}
    </View>
  );
}

function BubbleContent({ title, body, action, onAction }: Pick<CoachBubbleProps, 'title' | 'body' | 'action' | 'onAction'>) {
  return (
    <>
      <View style={styles.header}>
        <View style={styles.icon}><Sparkles size={14} color={colors.purple} /></View>
        <Text style={styles.title}>{title}</Text>
      </View>
      <Text style={styles.body}>{body}</Text>
      {action && onAction ? (
        <Pressable accessibilityRole="button" onPress={onAction} style={({ pressed }) => [styles.actionBtn, pressed && styles.pressed]}>
          <Text style={styles.actionText}>{action}</Text>
        </Pressable>
      ) : null}
    </>
  );
}

const styles = StyleSheet.create({
  absoluteWrapper: {
    position: 'absolute',
    width: 300,
    zIndex: 999,
    elevation: 10,
  },
  fallbackPosition: {
    position: 'absolute',
    top: 100,
    alignSelf: 'center',
    width: 300,
    zIndex: 999,
  },
  inlineWrapper: {
    position: 'relative',
    width: '100%',
    zIndex: 20,
  },
  container: {
    padding: 14,
    borderRadius: 20,
    borderCurve: 'continuous',
    backgroundColor: '#F5F3FF',
    borderWidth: 1,
    borderColor: '#C4B5FD',
    boxShadow: '0 10px 25px rgba(0,0,0,0.15)',
  },
  arrow: {
    position: 'absolute',
    width: 0,
    height: 0,
    borderLeftWidth: 10,
    borderRightWidth: 10,
    borderLeftColor: 'transparent',
    borderRightColor: 'transparent',
  },
  arrowUp: {
    top: -10,
    borderBottomWidth: 10,
    borderBottomColor: '#C4B5FD', // match border
  },
  arrowDown: {
    bottom: -10,
    borderTopWidth: 10,
    borderTopColor: '#C4B5FD',
  },
  pointerLeft: { left: 48 },
  pointerCenter: { left: '50%', marginLeft: -10 },
  pointerRight: { right: 48 },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 6,
  },
  icon: {
    width: 24,
    height: 24,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.white,
  },
  title: {
    color: colors.ink,
    fontFamily: fonts.bold,
    fontSize: 13,
  },
  body: {
    color: colors.muted,
    fontFamily: fonts.regular,
    fontSize: 10,
    lineHeight: 15,
  },
  actionBtn: {
    alignSelf: 'flex-start',
    marginTop: 10,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 12,
    backgroundColor: colors.purple,
  },
  actionText: {
    color: colors.white,
    fontFamily: fonts.bold,
    fontSize: 9,
    letterSpacing: 0.5,
  },
  pressed: {
    opacity: 0.86,
    transform: [{ scale: 0.97 }],
  },
});
