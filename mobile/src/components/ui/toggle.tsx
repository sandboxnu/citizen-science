import { Pressable, StyleSheet, View } from 'react-native';

import { Palette, Spacing } from '@/constants/theme';

/** Design-system on/off switch (Figma "Toggle Button"): blue when on, grey when off. */
export function Toggle({ value, onChange, label }: { value: boolean; onChange: (value: boolean) => void; label: string }) {
  return (
    <Pressable
      style={[styles.toggle, value ? styles.toggleOn : styles.toggleOff]}
      onPress={() => onChange(!value)}
      hitSlop={Spacing.two}
      accessibilityRole="switch"
      accessibilityLabel={label}
      accessibilityState={{ checked: value }}>
      <View style={[styles.knob, value && styles.knobOn]} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  toggle: {
    width: 50,
    height: 28,
    borderRadius: 14,
    padding: 2,
    justifyContent: 'center',
  },
  toggleOn: { backgroundColor: Palette.brand.primary.default },
  toggleOff: { backgroundColor: Palette.background.neutral.disabled },
  knob: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: Palette.background.neutral.primary,
  },
  knobOn: { alignSelf: 'flex-end' },
});
