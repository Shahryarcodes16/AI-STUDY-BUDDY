import React from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';

import { useNotes } from '../../context/NotesContext';
import { useTheme } from '../../context/ThemeContext';
import { Card } from '../../components/Card';
import { EmptyState } from '../../components/EmptyState';

export const ProgressScreen: React.FC = () => {
  const { colors } = useTheme();
  const { notes, stats } = useNotes();

  const avgQuizScore =
    stats.totalQuizQuestions > 0
      ? Math.round((stats.totalQuizScore / stats.totalQuizQuestions) * 100)
      : 0;

  const bookmarkedCards = notes.reduce(
    (sum, n) => sum + n.flashcards.filter((fc) => fc.bookmarked).length,
    0
  );

  return (
    <SafeAreaView edges={['top']} style={[styles.safe, { backgroundColor: colors.background }]}>
      <ScrollView contentContainerStyle={styles.scroll}>
        <Text style={[styles.title, { color: colors.text }]}>Your Progress</Text>
        <Text style={[styles.subtitle, { color: colors.textSecondary }]}>
          Track your daily study streak, flashcards revised, and quiz mastery.
        </Text>

        <Card style={[styles.streakCard, { backgroundColor: colors.primary }]}>
          <View style={styles.streakRow}>
            <View>
              <Text style={styles.streakLabel}>Daily Study Streak</Text>
              <Text style={styles.streakNumber}>
                {stats.streakDays} {stats.streakDays === 1 ? 'Day' : 'Days'}
              </Text>
              <Text style={styles.streakHint}>
                {stats.streakDays > 0
                  ? 'Keep going! Study a note or quiz daily to grow your streak.'
                  : 'Generate a note, revise flashcards, or take a quiz to start your streak!'}
              </Text>
            </View>
            <View style={styles.flameCircle}>
              <Ionicons name="flame" size={34} color="#FBBF24" />
            </View>
          </View>
        </Card>

        <View style={styles.grid}>
          <Card style={styles.statCard}>
            <View style={[styles.statIcon, { backgroundColor: colors.primarySoft }]}>
              <Ionicons name="document-text" size={20} color={colors.primary} />
            </View>
            <Text style={[styles.statValue, { color: colors.text }]}>{notes.length}</Text>
            <Text style={[styles.statLabel, { color: colors.textSecondary }]}>Notes Created</Text>
          </Card>

          <Card style={styles.statCard}>
            <View style={[styles.statIcon, { backgroundColor: colors.secondarySoft }]}>
              <Ionicons name="layers" size={20} color={colors.secondary} />
            </View>
            <Text style={[styles.statValue, { color: colors.text }]}>{stats.flashcardsRevised}</Text>
            <Text style={[styles.statLabel, { color: colors.textSecondary }]}>Cards Revised</Text>
          </Card>

          <Card style={styles.statCard}>
            <View style={[styles.statIcon, { backgroundColor: colors.accentSoft }]}>
              <Ionicons name="checkmark-done" size={20} color={colors.accent} />
            </View>
            <Text style={[styles.statValue, { color: colors.text }]}>{stats.quizzesCompleted}</Text>
            <Text style={[styles.statLabel, { color: colors.textSecondary }]}>Quizzes Taken</Text>
          </Card>

          <Card style={styles.statCard}>
            <View style={[styles.statIcon, { backgroundColor: colors.successSoft }]}>
              <Ionicons name="trophy" size={20} color={colors.success} />
            </View>
            <Text style={[styles.statValue, { color: colors.text }]}>{avgQuizScore}%</Text>
            <Text style={[styles.statLabel, { color: colors.textSecondary }]}>Avg Quiz Score</Text>
          </Card>
        </View>

        <Card style={styles.bookmarkBanner}>
          <Ionicons name="bookmark" size={20} color={colors.accent} />
          <Text style={[styles.bookmarkText, { color: colors.text }]}>
            You have <Text style={{ fontWeight: '700' }}>{bookmarkedCards}</Text> important flashcards bookmarked for quick review.
          </Text>
        </Card>

        <Text style={[styles.sectionTitle, { color: colors.text }]}>Recent Quiz Scores</Text>

        {stats.recentAttempts.length === 0 ? (
          <Card>
            <EmptyState
              icon="bar-chart-outline"
              title="No quiz attempts yet"
              subtitle="Open any study note and take a quiz to see your score history here."
            />
          </Card>
        ) : (
          stats.recentAttempts.map((attempt, idx) => (
            <Card key={`${attempt.noteId}_${attempt.attemptedAt}_${idx}`} style={styles.attemptCard}>
              <View style={styles.attemptTop}>
                <Text style={[styles.attemptTitle, { color: colors.text }]} numberOfLines={1}>
                  {attempt.noteTitle}
                </Text>
                <Text
                  style={[
                    styles.attemptScore,
                    {
                      color:
                        attempt.percentage >= 70
                          ? colors.success
                          : attempt.percentage >= 50
                          ? colors.warning
                          : colors.danger,
                    },
                  ]}
                >
                  {attempt.score}/{attempt.total} ({attempt.percentage}%)
                </Text>
              </View>
              <View style={[styles.progressTrack, { backgroundColor: colors.surfaceElevated }]}>
                <View
                  style={[
                    styles.progressFill,
                    {
                      width: `${attempt.percentage}%`,
                      backgroundColor:
                        attempt.percentage >= 70
                          ? colors.success
                          : attempt.percentage >= 50
                          ? colors.warning
                          : colors.danger,
                    },
                  ]}
                />
              </View>
              <Text style={[styles.attemptDate, { color: colors.textMuted }]}>
                {new Date(attempt.attemptedAt).toLocaleString()}
              </Text>
            </Card>
          ))
        )}
      </ScrollView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safe: { flex: 1 },
  scroll: { padding: 18, paddingBottom: 32 },
  title: { fontSize: 26, fontWeight: '800', letterSpacing: -0.4 },
  subtitle: { fontSize: 13.5, marginTop: 4, marginBottom: 16 },
  streakCard: { marginBottom: 16, borderWidth: 0, padding: 20 },
  streakRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  streakLabel: { color: 'rgba(255,255,255,0.85)', fontSize: 13, fontWeight: '600' },
  streakNumber: { color: '#FFFFFF', fontSize: 32, fontWeight: '800', marginVertical: 4 },
  streakHint: { color: 'rgba(255,255,255,0.85)', fontSize: 12.5, maxWidth: 230, lineHeight: 18 },
  flameCircle: {
    width: 62,
    height: 62,
    borderRadius: 31,
    backgroundColor: 'rgba(255,255,255,0.16)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    gap: 12,
    marginBottom: 14,
  },
  statCard: { width: '48%', padding: 16 },
  statIcon: {
    width: 38,
    height: 38,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 10,
  },
  statValue: { fontSize: 24, fontWeight: '800' },
  statLabel: { fontSize: 12.5, fontWeight: '500', marginTop: 2 },
  bookmarkBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginBottom: 20,
  },
  bookmarkText: { flex: 1, fontSize: 13.5, lineHeight: 19 },
  sectionTitle: { fontSize: 18, fontWeight: '700', marginBottom: 12 },
  attemptCard: { marginBottom: 10 },
  attemptTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 10,
    marginBottom: 8,
  },
  attemptTitle: { flex: 1, fontSize: 15, fontWeight: '700' },
  attemptScore: { fontSize: 14, fontWeight: '700' },
  progressTrack: {
    height: 8,
    borderRadius: 4,
    overflow: 'hidden',
    marginBottom: 6,
  },
  progressFill: { height: '100%', borderRadius: 4 },
  attemptDate: { fontSize: 11.5 },
});
