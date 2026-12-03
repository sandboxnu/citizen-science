import { Image } from 'expo-image';
import { useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { ActivityIndicator, FlatList, Pressable, RefreshControl, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { FeedEmptyState } from '@/components/feed/feed-empty-state';
import { FeedPost } from '@/components/feed/feed-post';
import { FeedSeparator } from '@/components/feed/feed-separator';
import { SearchBar } from '@/components/ui/search-bar';
import { FeedColors, Spacing } from '@/constants/theme';
import { useAuth } from '@/hooks/use-auth';
import { useFeed } from '@/hooks/use-feed';

export default function FeedScreen() {
  const { user } = useAuth();
  const { posts, status, hasMore, loadMore, refresh } = useFeed(user?.uid);
  const [query, setQuery] = useState('');

  const { submittedAt } = useLocalSearchParams<{ submittedAt?: string }>();

  useEffect(() => {
    if (submittedAt) refresh();
  }, [submittedAt, refresh]);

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
        {/* TODO: search and filters aren't wired to the feed query yet. */}
        <SearchBar
          style={styles.search}
          value={query}
          onChangeText={setQuery}
          placeholder="Search incident, address, or place..."
          accessibilityLabel="Search feed"
        />
        <Pressable style={styles.filterButton} hitSlop={4} accessibilityRole="button" accessibilityLabel="Filter feed">
          <Image source={require('@/assets/images/feedIcons/filter.svg')} style={styles.filterIcon} />
        </Pressable>
      </View>

      <FlatList
        data={posts}
        keyExtractor={(post) => post.id}
        renderItem={({ item }) => <FeedPost post={item} />}
        contentContainerStyle={styles.list}
        ItemSeparatorComponent={FeedSeparator}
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
  search: { flex: 1 },
  filterButton: { width: 36, height: 36, alignItems: 'center', justifyContent: 'center' },
  filterIcon: { width: 24, height: 24 },
  list: { paddingTop: Spacing.three, paddingBottom: Spacing.five },
  footer: { paddingVertical: Spacing.four },
});
