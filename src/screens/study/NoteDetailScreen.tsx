import React, { useState } from 'react';
import { Alert, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { Ionicons } from '@expo/vector-icons';

import { useNotes } from '../../context/NotesContext';
import { useTheme } from '../../context/ThemeContext';
import { RootStackParamList } from '../../navigation/types';
import { Button } from '../../components/Button';
import { Card } from '../../components/Card';
import { EmptyState } from '../../components/EmptyState';

type Props = NativeStackScreenProps<RootStackParamList, 'NoteDetail'>;
type TabKey = 'summary' | 'flashcards' | 'quiz';

export const NoteDetailScreen: React.FC<Props> = ({ route, navigation }) => {
  const { noteId } = route.params;
  const { colors } = useTheme();
  const { getNoteById, deleteNote } = useNotes();
  const [activeTab, setActiveTab] = useState<TabKey>('summary');

  const note = getNoteById(noteId);

  if (!note) {
    return (
      <SafeAreaView style={[styles.safe, { backgroundColor: colors.background }]}>
        <EmptyState
          icon="alert-circle-outline"
          title="Note not found"
          subtitle="This note may have been deleted."
        />
      </SafeAreaView>
    );
  }

  const handleDelete = () => {
    Alert.alert('Delete Note', `Delete "${note.title}"?`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          await deleteNote(note.id);
          navigation.goBack();
        },
      },
    ]);
  };

  return (
    <SafeAreaView edges={['bottom']} style={[styles.safe, { backgroundColor: colors.background }]}>
      <ScrollView contentContainerStyle={styles.scroll}>
        <View style={styles.metaRow}>
          <View style={[styles.badge, { backgroundColor: colors.primarySoft }]}>
            <Text style={[styles.badgeText, { color: colors.primary }]}>{note.subject}</Text>
          </View>
          <View style={[styles.badge, { backgroundColor: colors.secondarySoft }]}>
            <Text style={[styles.badgeText, { color: colors.secondary }]}>
              {note.sourceType === 'pdf' ? `PDF: ${note.sourceFileName || 'Document'}` : 'Text Notes'}
            </Text>
          </View>
        </View>

        <Text style={[styles.title, { color: colors.text }]}>{note.title}</Text>
        <Text style={[styles.date, { color: colors.textMuted }]}>
          Created {new Date(note.createdAt).toLocaleDateString()}
        </Text>

        <View style={[styles.segmentBar, { backgroundColor: colors.surfaceElevated }]}>
          {(['summary', 'flashcards', 'quiz'] as TabKey[]).map((tab) => {
            const active = activeTab === tab;
            const label =
              tab === 'summary'
                ? 'Summary'
                : tab === 'flashcards'
                ? `Cards (${note.flashcards.length})`
                : `Quiz (${note.quiz.length})`;
            return (
              <TouchableOpacity
                key={tab}
                onPress={() => setActiveTab(tab)}
                style={[
                  styles.segmentBtn,
                  active && { backgroundColor: colors.surface },
                ]}
              >
                <Text
                  style={[
                    styles.segmentText,
                    { color: active ? colors.primary : colors.textSecondary },
                  ]}
                >
                  {label}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>

        {activeTab === 'summary' ? (
          <View>
            <Card style={styles.sectionCard}>
              <Text style={[styles.cardHeading, { color: colors.text }]}>AI Summary</Text>
              <Text style={[styles.bodyText, { color: colors.textSecondary }]}>{note.summary}</Text>
            </Card>

            {note.keyPoints.length > 0 ? (
              <Card style={styles.sectionCard}>
                <Text style={[styles.cardHeading, { color: colors.text }]}>Key Takeaways</Text>
                {note.keyPoints.map((point, index) => (
                  <View key={index} style={styles.bulletRow}>
                    <View style={[styles.bulletDot, { backgroundColor: colors.primary }]} />
                    <Text style={[styles.bulletText, { color: colors.textSecondary }]}>{point}</Text>
                  </View>
                ))}
              </Card>
            ) : null}
          </View>
        ) : null}

        {activeTab === 'flashcards' ? (
          <View>
            <Button
              title="Practice Swipeable Flashcards"
              onPress={() => navigation.navigate('FlashcardPractice', { noteId: note.id })}
              icon={<Ionicons name="layers-outline" size={19} color="#FFFFFF" />}
              style={styles.ctaBtn}
            />
            {note.flashcards.map((card, idx) => (
              <Card key={card.id} style={styles.previewCard}>
                <View style={styles.previewHeader}>
                  <Text style={[styles.previewIndex, { color: colors.primary }]}>
                    Card {idx + 1}
                  </Text>
                  {card.bookmarked ? (
                    <Ionicons name="bookmark" size={16} color={colors.accent} />
                  ) : null}
                </View>
                <Text style={[styles.previewQ, { color: colors.text }]}>{card.question}</Text>
                <Text style={[styles.previewA, { color: colors.textSecondary }]}>{card.answer}</Text>
              </Card>
            ))}
          </View>
        ) : null}

        {activeTab === 'quiz' ? (
          <View>
            {note.lastQuizAttempt ? (
              <Card style={[styles.scoreBanner, { backgroundColor: colors.successSoft, borderColor: colors.success }]}>
                <Ionicons name="trophy" size={22} color={colors.success} />
                <View style={styles.scoreBannerTextWrap}>
                  <Text style={[styles.scoreBannerTitle, { color: colors.text }]}>
                    Last Score: {note.lastQuizAttempt.score}/{note.lastQuizAttempt.total} ({note.lastQuizAttempt.percentage}%)
                  </Text>
                  <Text style={[styles.scoreBannerSub, { color: colors.textSecondary }]}>
                    Attempted {new Date(note.lastQuizAttempt.attemptedAt).toLocaleDateString()}
                  </Text>
                </View>
              </Card>
            ) : null}

            <Button
              title={note.lastQuizAttempt ? 'Retake Quiz' : 'Start Quiz'}
              variant="secondary"
              onPress={() => navigation.navigate('QuizAttempt', { noteId: note.id })}
              icon={<Ionicons name="play-circle-outline" size={20} color="#FFFFFF" />}
              style={styles.ctaBtn}
            />

            {note.quiz.map((q, idx) => (
              <Card key={q.id} style={styles.previewCard}>
                <Text style={[styles.previewIndex, { color: colors.secondary }]}>
                  Question {idx + 1}
                </Text>
                <Text style={[styles.previewQ, { color: colors.text }]}>{q.question}</Text>
                <Text style={[styles.quizHint, { color: colors.textMuted }]}>
                  4 multiple-choice options
                </Text>
              </Card>
            ))}
          </View>
        ) : null}

        <Button
          title="Delete Study Note"
          variant="outline"
          onPress={handleDelete}
          style={styles.deleteBtn}
          textStyle={{ color: colors.danger }}
        />
      </ScrollView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safe: { flex: 1 },
  scroll: { padding: 18, paddingBottom: 36 },
  metaRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 10 },
  badge: { paddingHorizontal: 10, paddingVertical: 5, borderRadius: 10 },
  badgeText: { fontSize: 12, fontWeight: '700' },
  title: { fontSize: 24, fontWeight: '800', letterSpacing: -0.3 },
  date: { fontSize: 12.5, marginTop: 4, marginBottom: 16 },
  segmentBar: {
    flexDirection: 'row',
    borderRadius: 14,
    padding: 4,
    marginBottom: 16,
  },
  segmentBtn: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: 11,
    alignItems: 'center',
  },
  segmentText: { fontSize: 13.5, fontWeight: '700' },
  sectionCard: { marginBottom: 14 },
  cardHeading: { fontSize: 17, fontWeight: '700', marginBottom: 10 },
  bodyText: { fontSize: 14.5, lineHeight: 22 },
  bulletRow: { flexDirection: 'row', alignItems: 'flex-start', gap: 10, marginBottom: 10 },
  bulletDot: { width: 7, height: 7, borderRadius: 4, marginTop: 7 },
  bulletText: { flex: 1, fontSize: 14.5, lineHeight: 21 },
  ctaBtn: { marginBottom: 14 },
  previewCard: { marginBottom: 10 },
  previewHeader: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 6 },
  previewIndex: { fontSize: 12, fontWeight: '700', marginBottom: 4 },
  previewQ: { fontSize: 15, fontWeight: '700', marginBottom: 6 },
  previewA: { fontSize: 14, lineHeight: 20 },
  quizHint: { fontSize: 12.5 },
  scoreBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginBottom: 14,
  },
  scoreBannerTextWrap: { flex: 1 },
  scoreBannerTitle: { fontSize: 15, fontWeight: '700' },
  scoreBannerSub: { fontSize: 12, marginTop: 2 },
  deleteBtn: { marginTop: 18, borderColor: 'transparent' },
});
