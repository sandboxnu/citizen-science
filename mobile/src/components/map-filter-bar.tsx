import { useEffect, useRef, type ComponentRef, type ReactNode, type Ref } from 'react';
import { ScrollView, StyleSheet, TextInput, View } from 'react-native';

import type { MapOverlayFilters } from '@/components/map-overlay-sheet';
import { FilterChip } from '@/components/ui/filter-chip';
import { SearchBar } from '@/components/ui/search-bar';
import { Spacing } from '@/constants/theme';
import { DEFAULT_TIMEFRAME, isDefaultTimeframe, timeframeLabel, type Timeframe } from '@/lib/timeframe';

type MapFilterBarProps = {
  filters: MapOverlayFilters;
  timeframe: Timeframe;
  onOpenOverlay: () => void;
  onOpenTimeframe: () => void;
  onChange: (filters: MapOverlayFilters) => void;
  onTimeframeChange: (timeframe: Timeframe) => void;
  query: string;
  onChangeQuery: (query: string) => void;
  onFocusSearch: () => void;
  onClearQuery: () => void;
  inputRef?: Ref<ComponentRef<typeof TextInput>>;
  // Search results dropdown. When present it replaces the chips.
  results?: ReactNode;
};

// Search bar plus the filter chips that float over the top of the map.
export function MapFilterBar({
  filters,
  timeframe,
  onOpenOverlay,
  onOpenTimeframe,
  onChange,
  onTimeframeChange,
  query,
  onChangeQuery,
  onFocusSearch,
  onClearQuery,
  inputRef,
  results,
}: MapFilterBarProps) {
  // The "Map Overlay" chip turns blue whenever any disaster overlay is on.
  const anyActive = Object.values(filters).some(Boolean);
  const timeframeActive = !isDefaultTimeframe(timeframe);

  const scrollRef = useRef<ComponentRef<typeof ScrollView>>(null);
  const scrollToEndPending = useRef(false);
  const tagCount = Number(timeframeActive) + Number(filters.flooding);
  const previousTagCount = useRef(tagCount);
  useEffect(() => {
    if (tagCount > previousTagCount.current) scrollToEndPending.current = true;
    previousTagCount.current = tagCount;
  }, [tagCount]);

  return (
    <View style={[styles.container, results ? styles.containerWithResults : null]}>
      {/* No border: the bar floats over the map. */}
      <SearchBar
        ref={inputRef}
        style={styles.search}
        value={query}
        onChangeText={onChangeQuery}
        onClear={onClearQuery}
        onFocus={onFocusSearch}
        placeholder="Search address or place..."
        accessibilityLabel="Search"
      />

      {results ?? (
        <ScrollView
          horizontal
          ref={scrollRef}
          showsHorizontalScrollIndicator={false}
          onContentSizeChange={() => {
            if (!scrollToEndPending.current) return;
            scrollToEndPending.current = false;
            scrollRef.current?.scrollToEnd({ animated: true });
          }}
          style={styles.chipsScroll}
          contentContainerStyle={styles.chips}>
          <FilterChip
            label="Timeframe"
            active={timeframeActive}
            icon={
              timeframeActive
                ? require('@/assets/images/mapIcons/timer-light.svg')
                : require('@/assets/images/mapIcons/timer-dark.svg')
            }
            trailingIcon={
              timeframeActive
                ? require('@/assets/images/mapIcons/chevron-down-light.svg')
                : require('@/assets/images/mapIcons/chevron-down-dark.svg')
            }
            onPress={onOpenTimeframe}
            accessibilityLabel="Open timeframe filter"
          />
          <FilterChip
            label="Map Overlay"
            active={anyActive}
            icon={
              anyActive
                ? require('@/assets/images/mapIcons/layers-light.svg')
                : require('@/assets/images/mapIcons/layers-dark.svg')
            }
            trailingIcon={
              anyActive
                ? require('@/assets/images/mapIcons/chevron-down-light.svg')
                : require('@/assets/images/mapIcons/chevron-down-dark.svg')
            }
            onPress={onOpenOverlay}
            accessibilityLabel="Open map overlay filters"
          />
          {timeframeActive && (
            <FilterChip
              label={timeframeLabel(timeframe)}
              active
              icon={require('@/assets/images/mapIcons/timer-light.svg')}
              trailingIcon={require('@/assets/images/mapIcons/close.svg')}
              onPress={onOpenTimeframe}
              accessibilityLabel="Open timeframe filter"
              onTrailingPress={() => onTimeframeChange(DEFAULT_TIMEFRAME)}
              trailingAccessibilityLabel="Remove timeframe filter"
            />
          )}
          {filters.flooding && (
            <FilterChip
              label="Flooding"
              active
              icon={require('@/assets/images/mapIcons/waves.svg')}
              trailingIcon={require('@/assets/images/mapIcons/close.svg')}
              onPress={onOpenOverlay}
              accessibilityLabel="Open map overlay filters"
              onTrailingPress={() => onChange({ ...filters, flooding: false })}
              trailingAccessibilityLabel="Remove flooding overlay"
            />
          )}
        </ScrollView>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { gap: Spacing.two },
  containerWithResults: { gap: Spacing.one },
  search: { borderWidth: 0 },
  icon: { width: 16, height: 16 },
  chipsScroll: { flexGrow: 0, marginHorizontal: -Spacing.five },
  chips: {
    flexDirection: 'row',
    gap: Spacing.two,
    paddingHorizontal: Spacing.five,
  },
});
