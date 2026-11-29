import { Image } from 'expo-image';
import { useState } from 'react';
import { ActivityIndicator, FlatList, Pressable, RefreshControl, StyleSheet, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { FeedEmptyState } from '@/components/feed/feed-empty-state';
import { FeedPost } from '@/components/feed/feed-post';
import { FeedColors, FontFamily, Spacing } from '@/constants/theme';
import { useAuth } from '@/hooks/use-auth';
import { useFeed } from '@/hooks/use-feed';

// Community feed: reports within 50 miles of the user (FEED_RADIUS_MILES), newest first, loaded a page at a time.
export default function FeedScreen() {
  const { user } = useAuth();
  const { posts, status, hasMore, loadMore, refresh } = useFeed(user?.uid);
  const [query, setQuery] = useState('');

  if (status === 'loading') {
    return (
      <SafeAreaView style={[styles.container, styles.center]} edges={['top']}>
        <ActivityIndicator color={FeedColors.emptyTitle} />
      </SafeAreaView>
    );
  }

  if (posts.length === 0 && status !== 'refreshing') {
    return (
      <SafeAreaView style={styles.container} edges={['top']}>
        <FlatList
          data={[]}
          renderItem={() => null}
          contentContainerStyle={styles.center}
          refreshControl={<RefreshControl refreshing={false} onRefresh={refresh} />}
          ListEmptyComponent={
            status === 'error' ? (
              <FeedEmptyState title="Couldn't load posts." body="Pull down to try again." />
            ) : (
              <FeedEmptyState title="There are no posts yet." body="Reports submitted will show up in this feed." />
            )
          }
        />
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <View style={styles.header}>
        <View style={styles.search}>
          <Image source={require('@/assets/images/mapIcons/search.svg')} style={styles.searchIcon} />
          {/* TODO: search and filters aren't wired to the feed query yet. */}
          <TextInput
            style={styles.searchInput}
            value={query}
            onChangeText={setQuery}
            placeholder="Search incident, address, or place..."
            placeholderTextColor={FeedColors.searchPlaceholder}
            autoCorrect={false}
            returnKeyType="search"
            accessibilityLabel="Search feed"
          />
        </View>
        <Pressable style={styles.filterButton} hitSlop={4} accessibilityRole="button" accessibilityLabel="Filter feed">
          <Image source={require('@/assets/images/feedIcons/filter.svg')} style={styles.filterIcon} />
        </Pressable>
      </View>

      <FlatList
        data={posts}
        keyExtractor={(post) => post.id}
        renderItem={({ item }) => <FeedPost post={item} />}
        contentContainerStyle={styles.list}
        ItemSeparatorComponent={Separator}
        onEndReached={hasMore ? loadMore : undefined}
        onEndReachedThreshold={1.5}
        refreshControl={<RefreshControl refreshing={status === 'refreshing'} onRefresh={refresh} />}
        ListFooterComponent={
          status === 'loadingMore' ? <ActivityIndicator style={styles.footer} color={FeedColors.subtle} /> : undefined
        }
        initialNumToRender={3}
        maxToRenderPerBatch={4}
        windowSize={7}
        removeClippedSubviews
      />
    </SafeAreaView>
  );
}

function Separator() {
  return <View style={styles.separator} />;
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: FeedColors.background },
  center: { flexGrow: 1, alignItems: 'center', justifyContent: 'center' },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.ten,
    padding: Spacing.two,
    backgroundColor: FeedColors.header,
  },
  search: {
    flex: 1,
    height: 40,
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
    paddingHorizontal: Spacing.ten,
    borderRadius: 8,
    borderWidth: 0.5,
    borderColor: FeedColors.searchBorder,
    backgroundColor: FeedColors.background,
  },
  searchIcon: { width: 16, height: 16 },
  searchInput: {
    flex: 1,
    padding: 0,
    fontFamily: FontFamily.regular,
    fontSize: 14,
    color: FeedColors.username,
  },
  filterButton: { width: 36, height: 36, alignItems: 'center', justifyContent: 'center' },
  filterIcon: { width: 24, height: 24 },
  list: { paddingTop: Spacing.three, paddingBottom: Spacing.five },
  separator: { height: Spacing.three },
  footer: { paddingVertical: Spacing.four },
});
