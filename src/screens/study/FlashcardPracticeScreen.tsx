import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Animated,
  Dimensions,
  PanResponder,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { Ionicons } from '@expo/vector-icons';

import { useNotes } from '../../context/NotesContext';
import { useTheme } from '../../context/ThemeContext';
import { RootStackParamList } from '../../navigation/types';
import { Flashcard } from '../../types';
import { Button } from '../../components/Button';
import { EmptyState } from '../../components/EmptyState';

type Props = NativeStackScreenProps<RootStackParamList, 'FlashcardPractice'>;
const SCREEN_WIDTH = Dimensions.get('window').width;
const SWIPE_THRESHOLD = SCREEN_WIDTH * 0.25;

export const FlashcardPracticeScreen: React.FC<Props> = ({ route }) => {
  const { noteId } = route.params;
  const { colors } = useTheme();
  const { getNoteById, toggleFlashcardBookmark, recordFlashcardRevised } = useNotes();

  const note = getNoteById(noteId);
  const [shuffledOrder, setShuffledOrder] = useState<string[] | null>(null);
  const [bookmarkedOnly, setBookmarkedOnly] = useState(false);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isFlipped, setIsFlipped] = useState(false);

  const position = useRef(new Animated.ValueXY()).current;
  const flipAnim = useRef(new Animated.Value(0)).current;
  const revisedSet = useRef<Set<string>>(new Set());

  const cards: Flashcard[] = useMemo(() => {
    if (!note) return [];
    let list = [...note.flashcards];
    if (shuffledOrder) {
      const map = new Map(list.map((c) => [c.id, c]));
      list = shuffledOrder.map((id) => map.get(id)).filter((c): c is Flashcard => Boolean(c));
    }
    if (bookmarkedOnly) {
      list = list.filter((c) => c.bookmarked);
    }
    return list;
  }, [note, shuffledOrder, bookmarkedOnly]);

  const safeIndex = Math.min(currentIndex, Math.max(0, cards.length - 1));
  const currentCard = cards[safeIndex];

  useEffect(() => {
    setIsFlipped(false);
    flipAnim.setValue(0);
    position.setValue({ x: 0, y: 0 });
  }, [safeIndex, flipAnim, position]);

  const markRevisedIfNeeded = (cardId?: string) => {
    if (!cardId || revisedSet.current.has(cardId)) return;
    revisedSet.current.add(cardId);
    recordFlashcardRevised(1).catch(() => {});
  };

  const handleFlip = () => {
    const toValue = isFlipped ? 0 : 1;
    Animated.spring(flipAnim, {
      toValue,
      friction: 8,
      tension: 40,
      useNativeDriver: true,
    }).start();
    if (!isFlipped && currentCard) {
      markRevisedIfNeeded(currentCard.id);
    }
    setIsFlipped(!isFlipped);
  };

  const goToCard = (direction: 'next' | 'prev') => {
    if (cards.length === 0) return;
    if (currentCard) markRevisedIfNeeded(currentCard.id);

    if (direction === 'next') {
      setCurrentIndex((prev) => (prev + 1) % cards.length);
    } else {
      setCurrentIndex((prev) => (prev - 1 + cards.length) % cards.length);
    }
  };

  const swipeOut = (direction: 'left' | 'right') => {
    const x = direction === 'right' ? SCREEN_WIDTH + 80 : -SCREEN_WIDTH - 80;
    Animated.timing(position, {
      toValue: { x, y: 0 },
      duration: 200,
      useNativeDriver: true,
    }).start(() => {
      position.setValue({ x: 0, y: 0 });
      goToCard(direction === 'left' ? 'next' : 'prev');
    });
  };

  const panResponder = useMemo(
    () =>
      PanResponder.create({
        onMoveShouldSetPanResponder: (_, gesture) => Math.abs(gesture.dx) > 12,
        onPanResponderMove: (_, gesture) => {
          position.setValue({ x: gesture.dx, y: gesture.dy * 0.15 });
        },
        onPanResponderRelease: (_, gesture) => {
          if (gesture.dx > SWIPE_THRESHOLD) {
            swipeOut('right');
          } else if (gesture.dx < -SWIPE_THRESHOLD) {
            swipeOut('left');
          } else {
            Animated.spring(position, {
              toValue: { x: 0, y: 0 },
              useNativeDriver: true,
            }).start();
          }
        },
      }),
    [cards.length, safeIndex]
  );

  const handleShuffle = () => {
    if (!note) return;
    const ids = note.flashcards.map((c) => c.id);
    for (let i = ids.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [ids[i], ids[j]] = [ids[j], ids[i]];
    }
    setShuffledOrder(ids);
    setCurrentIndex(0);
  };

  if (!note) {
    return (
      <SafeAreaView style={[styles.safe, { backgroundColor: colors.background }]}>
        <EmptyState icon="alert-circle-outline" title="Note not found" subtitle="Unable to load flashcards." />
      </SafeAreaView>
    );
  }

  const rotate = position.x.interpolate({
    inputRange: [-SCREEN_WIDTH / 2, 0, SCREEN_WIDTH / 2],
    outputRange: ['-8deg', '0deg', '8deg'],
    extrapolate: 'clamp',
  });

  const cardScale = flipAnim.interpolate({
    inputRange: [0, 0.5, 1],
    outputRange: [1, 0.96, 1],
  });

  return (
    <SafeAreaView edges={['bottom']} style={[styles.safe, { backgroundColor: colors.background }]}>
      <View style={styles.toolbar}>
        <TouchableOpacity
          onPress={handleShuffle}
          style={[styles.toolBtn, { backgroundColor: colors.surface, borderColor: colors.border }]}
        >
          <Ionicons name="shuffle" size={18} color={colors.primary} />
          <Text style={[styles.toolText, { color: colors.text }]}>Shuffle</Text>
        </TouchableOpacity>

        <TouchableOpacity
          onPress={() => {
            setBookmarkedOnly((prev) => !prev);
            setCurrentIndex(0);
          }}
          style={[
            styles.toolBtn,
            {
              backgroundColor: bookmarkedOnly ? colors.accentSoft : colors.surface,
              borderColor: bookmarkedOnly ? colors.accent : colors.border,
            },
          ]}
        >
          <Ionicons
            name={bookmarkedOnly ? 'bookmark' : 'bookmark-outline'}
            size={18}
            color={colors.accent}
          />
          <Text style={[styles.toolText, { color: colors.text }]}>
            {bookmarkedOnly ? 'Important Only' : 'All Cards'}
          </Text>
        </TouchableOpacity>
      </View>

      {cards.length === 0 ? (
        <View style={styles.emptyWrap}>
          <EmptyState
            icon="bookmark-outline"
            title="No bookmarked cards"
            subtitle="Tap the bookmark icon on any flashcard to mark it as important."
          />
          {bookmarkedOnly ? (
            <Button title="Show All Cards" onPress={() => setBookmarkedOnly(false)} />
          ) : null}
        </View>
      ) : (
        <View style={styles.deckContainer}>
          <Text style={[styles.counter, { color: colors.textSecondary }]}>
            Card {safeIndex + 1} of {cards.length} • Swipe left/right or tap to flip
          </Text>

          <Animated.View
            {...panResponder.panHandlers}
            style={[
              styles.cardWrapper,
              {
                transform: [
                  { translateX: position.x },
                  { translateY: position.y },
                  { rotate },
                  { scale: cardScale },
                ],
              },
            ]}
          >
            <TouchableOpacity
              activeOpacity={0.95}
              onPress={handleFlip}
              style={[
                styles.flashcard,
                {
                  backgroundColor: isFlipped ? colors.primarySoft : colors.surface,
                  borderColor: isFlipped ? colors.primary : colors.border,
                  shadowColor: colors.shadow,
                },
              ]}
            >
              <View style={styles.cardTop}>
                <View
                  style={[
                    styles.sidePill,
                    { backgroundColor: isFlipped ? colors.primary : colors.surfaceElevated },
                  ]}
                >
                  <Text
                    style={[
                      styles.sideText,
                      { color: isFlipped ? '#FFFFFF' : colors.textSecondary },
                    ]}
                  >
                    {isFlipped ? 'ANSWER' : 'QUESTION'}
                  </Text>
                </View>

                <TouchableOpacity
                  hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
                  onPress={() => toggleFlashcardBookmark(note.id, currentCard.id)}
                >
                  <Ionicons
                    name={currentCard.bookmarked ? 'bookmark' : 'bookmark-outline'}
                    size={24}
                    color={currentCard.bookmarked ? colors.accent : colors.textMuted}
                  />
                </TouchableOpacity>
              </View>

              <View style={styles.cardBody}>
                <Text style={[styles.cardText, { color: colors.text }]}>
                  {isFlipped ? currentCard.answer : currentCard.question}
                </Text>
              </View>

              <Text style={[styles.tapHint, { color: colors.textMuted }]}>
                Tap card to see {isFlipped ? 'question' : 'answer'}
              </Text>
            </TouchableOpacity>
          </Animated.View>

          <View style={styles.navRow}>
            <Button
              title="Previous"
              variant="outline"
              onPress={() => goToCard('prev')}
              style={styles.navBtn}
            />
            <Button
              title="Next"
              onPress={() => goToCard('next')}
              style={styles.navBtn}
            />
          </View>
        </View>
      )}
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safe: { flex: 1 },
  toolbar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingHorizontal: 18,
    paddingTop: 12,
    gap: 12,
  },
  toolBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
    paddingVertical: 10,
    borderRadius: 12,
    borderWidth: 1,
  },
  toolText: { fontSize: 13.5, fontWeight: '600' },
  emptyWrap: { flex: 1, justifyContent: 'center', padding: 24 },
  deckContainer: {
    flex: 1,
    padding: 18,
    justifyContent: 'space-between',
  },
  counter: { textAlign: 'center', fontSize: 13, fontWeight: '500' },
  cardWrapper: {
    flex: 1,
    justifyContent: 'center',
    marginVertical: 14,
  },
  flashcard: {
    minHeight: 330,
    borderRadius: 24,
    padding: 22,
    borderWidth: 1.5,
    justifyContent: 'space-between',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.08,
    shadowRadius: 16,
    elevation: 4,
  },
  cardTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  sidePill: {
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: 10,
  },
  sideText: { fontSize: 11.5, fontWeight: '800', letterSpacing: 0.6 },
  cardBody: {
    flex: 1,
    justifyContent: 'center',
    paddingVertical: 20,
  },
  cardText: {
    fontSize: 20,
    fontWeight: '700',
    lineHeight: 28,
    textAlign: 'center',
  },
  tapHint: {
    textAlign: 'center',
    fontSize: 12.5,
    fontWeight: '500',
  },
  navRow: {
    flexDirection: 'row',
    gap: 12,
    paddingBottom: 6,
  },
  navBtn: { flex: 1 },
});
