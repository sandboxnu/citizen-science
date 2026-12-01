import { SymbolView } from 'expo-symbols';
import { Linking, Pressable, StyleSheet, Text, View } from 'react-native';

import { BorderWidth, FontFamily, ReportColors, Spacing } from '@/constants/theme';

export function WarningBanner({ onDismiss }: { onDismiss: () => void }) {
  return (
    <View style={styles.warning}>
      <View style={styles.warningBody}>
        <View style={styles.warningTitleRow}>
          <SymbolView
            name={{
              ios: 'exclamationmark.triangle',
              android: 'warning',
              web: 'warning',
            }}
            size={20}
            tintColor={ReportColors.warningText}
          />
          <Text style={styles.warningTitle}>Warning</Text>
        </View>
        <Text style={styles.warningText}>
          In the event of an emergency,{' '}
          <Text style={styles.warningLink} onPress={() => Linking.openURL('tel:911')} accessibilityRole="link">
            dial 911.
          </Text>
        </Text>
      </View>
      <Pressable
        onPress={onDismiss}
        hitSlop={Spacing.two}
        accessibilityRole="button"
        accessibilityLabel="Dismiss warning">
        <SymbolView
          name={{ ios: 'xmark', android: 'close', web: 'close' }}
          size={20}
          tintColor={ReportColors.warningText}
        />
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  warning: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.three,
    paddingHorizontal: Spacing.seven,
    paddingVertical: Spacing.seven,
    marginBottom: Spacing.two, // + content gap (24) = 32 between warning and card
    borderWidth: BorderWidth.default,
    borderRadius: 8,
    borderColor: ReportColors.warningBorder,
    backgroundColor: ReportColors.warningBackground,
  },
  warningBody: { flex: 1, gap: Spacing.one },
  warningTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.one,
  },
  warningTitle: {
    fontFamily: FontFamily.regular,
    fontSize: 16,
    color: ReportColors.warningText,
  },
  warningText: {
    fontFamily: FontFamily.regular,
    fontSize: 14,
    lineHeight: 16.8,
    color: ReportColors.warningText,
  },
  warningLink: { textDecorationLine: 'underline', fontSize: 14 },
});
