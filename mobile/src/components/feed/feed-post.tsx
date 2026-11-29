import { Image } from 'expo-image';
import { memo, useState } from 'react';
import {
  FlatList,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
  type TextLayoutEvent,
} from 'react-native';

import { DisasterPill } from '@/components/feed/disaster-pill';
import { EvidenceTag } from '@/components/feed/evidence-tag';
import { LocationPill } from '@/components/feed/location-pill';
import { SeverityTag } from '@/components/feed/severity-tag';
import { FeedColors, FontFamily, Spacing } from '@/constants/theme';
import { relativeTime, type FeedPost as FeedPostData, type FeedSlide } from '@/lib/feed';

const COLLAPSED_LINES = 2;
const READ_MORE = 'Read more';
// The photo is 393 x 392 in Figma: effectively square, full width.
const PHOTO_ASPECT = 392 / 393;

export const FeedPost = memo(function FeedPost({ post }: { post: FeedPostData }) {
  const { width } = useWindowDimensions();
  const [index, setIndex] = useState(0);
  const slide = post.slides[index] ?? post.slides[0];
  const photoHeight = Math.round(width * PHOTO_ASPECT);

  const onScrollEnd = (event: NativeSyntheticEvent<NativeScrollEvent>) => {
    const next = Math.round(event.nativeEvent.contentOffset.x / width);
    if (next !== index) setIndex(Math.min(Math.max(next, 0), post.slides.length - 1));
  };

  return (
    <View style={styles.post}>
      <View style={styles.profileRow}>
        <View style={styles.author}>
          <Image source={require('@/assets/images/feedIcons/avatar.svg')} style={styles.avatar} />
          <Text style={styles.username} numberOfLines={1}>
            {post.username ?? 'user'}
          </Text>
          <Text style={styles.time}>• {relativeTime(post.createdAt)}</Text>
        </View>
        <View style={styles.pills}>
          {post.placeName ? <LocationPill name={post.placeName} /> : null}
          <DisasterPill type={post.disasterType} />
        </View>
      </View>

      <View style={{ width, height: photoHeight }}>
        <FlatList
          data={post.slides}
          keyExtractor={(s) => s.key}
          horizontal
          pagingEnabled
          showsHorizontalScrollIndicator={false}
          onMomentumScrollEnd={onScrollEnd}
          renderItem={({ item }) => (
            <Image
              source={{ uri: item.photoUrl }}
              style={{ width, height: photoHeight, backgroundColor: FeedColors.photoPlaceholder }}
              contentFit="cover"
              transition={150}
              recyclingKey={item.key}
              accessibilityIgnoresInvertColors
            />
          )}
          getItemLayout={(_, i) => ({ length: width, offset: width * i, index: i })}
          initialNumToRender={1}
          windowSize={3}
        />
        {post.slides.length > 1 && (
          <View style={styles.dots} pointerEvents="none">
            {post.slides.map((s, i) => (
              <Image
                key={s.key}
                source={
                  i === index
                    ? require('@/assets/images/feedIcons/carousel-dot-active.svg')
                    : require('@/assets/images/feedIcons/carousel-dot.svg')
                }
                style={styles.dot}
              />
            ))}
          </View>
        )}
      </View>

      {(slide.concernType || slide.damageRating) && (
        <View style={styles.tags}>
          {slide.concernType ? <EvidenceTag type={slide.concernType} /> : null}
          {slide.damageRating ? <SeverityTag rating={slide.damageRating} /> : null}
        </View>
      )}

      <View style={styles.captionBlock}>
        {slide.description ? <Caption key={slide.key} slide={slide} /> : null}
        {/* Comments aren't built yet; this row matches the design's zero-comment state. */}
        <View style={styles.commentRow}>
          <Image source={require('@/assets/images/feedIcons/comment.svg')} style={styles.commentIcon} />
          <Text style={styles.commentText}>Leave the first comment</Text>
        </View>
      </View>
    </View>
  );
});

// Two lines ending in "... Read more"; tapping "Read more" shows the whole description for this photo.
function Caption({ slide }: { slide: FeedSlide }) {
  const text = slide.description ?? '';
  const [expanded, setExpanded] = useState(false);
  const [truncated, setTruncated] = useState<string | null>(null);

  // Lay the full text out off-screen once to find where line 2 ends, then trim room for "... Read more".
  const onMeasure = (event: TextLayoutEvent) => {
    const { lines } = event.nativeEvent;
    if (lines.length <= COLLAPSED_LINES) return setTruncated(null);
    const visible = lines
      .slice(0, COLLAPSED_LINES)
      .map((l) => l.text)
      .join('');
    setTruncated(visible.slice(0, Math.max(visible.length - READ_MORE.length - 5, 0)).trimEnd());
  };

  return (
    <View>
      <Text style={[styles.caption, styles.measure]} onTextLayout={onMeasure} aria-hidden>
        {text}
      </Text>
      {expanded || truncated === null ? (
        <Text style={styles.caption}>{text}</Text>
      ) : (
        <Text style={styles.caption}>
          {truncated}...{' '}
          <Text
            style={styles.readMore}
            onPress={() => setExpanded(true)}
            accessibilityRole="button"
            accessibilityLabel="Read full description">
            {READ_MORE}
          </Text>
        </Text>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  post: { gap: Spacing.seven },
  profileRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.three,
    paddingHorizontal: Spacing.three,
  },
  author: { flexDirection: 'row', alignItems: 'center', gap: Spacing.one, flexShrink: 1 },
  avatar: { width: 28, height: 28 },
  username: {
    fontFamily: FontFamily.regular,
    fontSize: 14,
    lineHeight: 17,
    color: FeedColors.username,
    flexShrink: 1,
  },
  time: { fontFamily: FontFamily.regular, fontSize: 12, color: FeedColors.subtle },
  pills: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two, flexShrink: 1 },
  dots: {
    position: 'absolute',
    bottom: 14,
    left: 0,
    right: 0,
    flexDirection: 'row',
    justifyContent: 'center',
    gap: Spacing.one,
  },
  dot: { width: 4, height: 4 },
  tags: { flexDirection: 'row', gap: Spacing.two, paddingHorizontal: Spacing.three },
  captionBlock: { gap: Spacing.two, paddingHorizontal: Spacing.three },
  caption: { fontFamily: FontFamily.regular, fontSize: 12, lineHeight: 14.4, color: FeedColors.caption },
  measure: { position: 'absolute', left: 0, right: 0, opacity: 0 },
  readMore: { color: FeedColors.subtle, textDecorationLine: 'underline' },
  commentRow: { flexDirection: 'row', alignItems: 'center', gap: Spacing.one },
  commentIcon: { width: 16, height: 16 },
  commentText: { fontFamily: FontFamily.regular, fontSize: 12, color: FeedColors.subtle },
});
