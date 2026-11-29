import { useEffect, useState, type ReactNode } from 'react';
import {
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  StyleSheet,
  useWindowDimensions,
  View,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import { GestureDetector, GestureHandlerRootView, usePanGesture } from 'react-native-gesture-handler';
import Animated, { useAnimatedStyle, useSharedValue, withSpring, withTiming } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { scheduleOnRN } from 'react-native-worklets';

import { Palette, Spacing } from '@/constants/theme';

// Drag the sheet down this far (or flick it this fast) to close it.
const DISMISS_DISTANCE = 120;
const DISMISS_VELOCITY = 1000;

type BottomSheetProps = {
  visible: boolean;
  /** Called when the user taps the backdrop, drags the sheet down, or presses Android back. */
  onClose: () => void;
  /** iOS only: fires once the sheet has fully closed, so another modal or picker can be presented. */
  onDismiss?: () => void;
  /** Rendered under the handle. Dragging it closes the sheet, like the handle. */
  header?: ReactNode;
  children?: ReactNode;
  /** The panel's padding, gap, etc. Bottom padding already covers the home indicator. */
  style?: StyleProp<ViewStyle>;
  /** Tallest the sheet may grow, as a fraction of the screen. Default 0.9. */
  maxHeightRatio?: number;
  accessibilityLabel?: string;
};

/**
 * Design-system bottom sheet (the Figma "pop up", a.k.a. the half-screen popup): a dimmed backdrop and a white panel that slides up from the
 * bottom with a drag handle. Tap the backdrop or drag the handle (or `header`) down to close. Used by the map overlay
 * and timeframe filters, the alert details, and the report photo picker.
 */
export function BottomSheet({
  visible,
  onClose,
  onDismiss,
  header,
  children,
  style,
  maxHeightRatio = 0.9,
  accessibilityLabel = 'Close',
}: BottomSheetProps) {
  const { height: windowHeight } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const translateY = useSharedValue(windowHeight);

  // Stay mounted while the sheet slides out after `visible` turns false.
  const [mounted, setMounted] = useState(visible);
  if (visible && !mounted) setMounted(true);

  useEffect(() => {
    if (visible) {
      translateY.set(windowHeight);
      translateY.set(withTiming(0, { duration: 250 }));
    } else {
      translateY.set(
        withTiming(windowHeight, { duration: 200 }, (finished) => {
          if (finished) scheduleOnRN(setMounted, false);
        })
      );
    }
  }, [visible, translateY, windowHeight]);

  const pan = usePanGesture({
    onUpdate: (event) => {
      translateY.set(Math.max(0, event.translationY));
    },
    onDeactivate: (event) => {
      if (event.translationY > DISMISS_DISTANCE || event.velocityY > DISMISS_VELOCITY) {
        scheduleOnRN(onClose);
      } else {
        translateY.set(withSpring(0));
      }
    },
  });

  const panelStyle = useAnimatedStyle(() => ({ transform: [{ translateY: translateY.get() }] }));

  return (
    <Modal visible={mounted} transparent animationType="fade" onRequestClose={onClose} onDismiss={onDismiss}>
      <GestureHandlerRootView style={styles.root}>
        <KeyboardAvoidingView style={styles.root} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
          <Pressable style={styles.backdrop} onPress={onClose} accessibilityLabel={accessibilityLabel} />
          <Animated.View
            style={[
              styles.panel,
              { maxHeight: windowHeight * maxHeightRatio, paddingBottom: Math.max(insets.bottom, Spacing.three) },
              style,
              panelStyle,
            ]}
            accessibilityViewIsModal>
            <GestureDetector gesture={pan}>
              <View>
                <View style={styles.handleArea}>
                  <View style={styles.handle} />
                </View>
                {header}
              </View>
            </GestureDetector>
            {children}
          </Animated.View>
        </KeyboardAvoidingView>
      </GestureHandlerRootView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, justifyContent: 'flex-end' },
  backdrop: { ...StyleSheet.absoluteFill, backgroundColor: Palette.backdrop },
  panel: {
    backgroundColor: Palette.background.neutral.primary,
    borderTopLeftRadius: Spacing.four,
    borderTopRightRadius: Spacing.four,
    overflow: 'hidden',
  },
  handleArea: { alignItems: 'center', paddingVertical: Spacing.three },
  handle: {
    width: 44,
    height: 4.4,
    borderRadius: 2.2,
    backgroundColor: Palette.background.neutral.disabled,
  },
});
