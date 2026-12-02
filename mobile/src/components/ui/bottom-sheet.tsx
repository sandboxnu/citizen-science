import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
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
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSpring,
  withTiming,
  type SharedValue,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { scheduleOnRN } from 'react-native-worklets';

import { Palette, Spacing } from '@/constants/theme';

const DISMISS_DISTANCE = 120;
const DISMISS_VELOCITY = 1000;

const SheetDragContext = createContext<{ translateY: SharedValue<number>; onClose: () => void } | null>(null);

// One pan gesture per draggable area: a gesture can only be attached to one GestureDetector.
function DragArea({ children }: { children: ReactNode }) {
  const drag = useContext(SheetDragContext);
  if (!drag) throw new Error('BottomSheetHeader must be inside a BottomSheet');
  const { translateY, onClose } = drag;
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
  return (
    <GestureDetector gesture={pan}>
      <View>{children}</View>
    </GestureDetector>
  );
}

/** Content that also drags the sheet, like the handle (e.g. a title area). */
export function BottomSheetHeader({ children }: { children: ReactNode }) {
  return <DragArea>{children}</DragArea>;
}

type BottomSheetProps = {
  visible: boolean;
  onClose: () => void;
  /** iOS only: fires once the sheet has fully closed, so another modal or picker can be presented. */
  onDismiss?: () => void;
  children?: ReactNode;
  style?: StyleProp<ViewStyle>;
  maxHeightRatio?: number;
  accessibilityLabel?: string;
};

/**
 * The half-screen popup. Not a Figma library component: designers draw it by hand on each screen as a frame named
 * "pop up" (24px top corners). Sized to its content, up to 90% of the screen.
 */
export function BottomSheet({
  visible,
  onClose,
  onDismiss,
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
            <SheetDragContext value={{ translateY, onClose }}>
              <DragArea>
                <View style={styles.handleArea}>
                  <View style={styles.handle} />
                </View>
              </DragArea>
              {children}
            </SheetDragContext>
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
