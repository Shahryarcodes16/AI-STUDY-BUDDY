import React, { useState } from 'react';
import { ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { Ionicons } from '@expo/vector-icons';

import { useNotes } from '../../context/NotesContext';
import { useTheme } from '../../context/ThemeContext';
import { RootStackParamList } from '../../navigation/types';
import { Button } from '../../components/Button';
import { Card } from '../../components/Card';
import { EmptyState } from '../../components/EmptyState';

type Props = NativeStackScreenProps<RootStackParamList, 'QuizAttempt'>;

export const QuizAttemptScreen: React.FC<Props> = ({ route, navigation }) => {
  const { noteId } = route.params;
  const { colors } = useTheme();
  const { getNoteById, recordQuizAttempt } = useNotes();

  const note = getNoteById(noteId);

  const [currentIdx, setCurrentIdx] = useState(0);
  const [selectedOption, setSelectedOption] = useState<number | null>(null);
  const [score, setScore] = useState(0);
  const [finished, setFinished] = useState(false);

  if (!note || note.quiz.length === 0) {
    return (
      <SafeAreaView style={[styles.safe, { backgroundColor: colors.background }]}>
        <EmptyState
          icon="help-circle-outline"
          title="No quiz available"
          subtitle="This note does not contain quiz questions."
        />
      </SafeAreaView>
    );
  }

  const questions = note.quiz;
  const currentQ = questions[currentIdx];
  const hasAnswered = selectedOption !== null;
  const progressPct = Math.round(((currentIdx + (finished ? 1 : 0)) / questions.length) * 100);

  const handleSelect = (idx: number) => {
    if (hasAnswered) return;
    setSelectedOption(idx);
    if (idx === currentQ.correctIndex) {
      setScore((prev) => prev + 1);
    }
  };

  const handleNext = async () => {
    if (currentIdx + 1 < questions.length) {
      setCurrentIdx((prev) => prev + 1);
      setSelectedOption(null);
    } else {
      setFinished(true);
      await recordQuizAttempt(note.id, score, questions.length);
    }
  };

  const handleRetake = () => {
    setCurrentIdx(0);
    setSelectedOption(null);
    setScore(0);
    setFinished(false);
  };

  if (finished) {
    const pct = Math.round((score / questions.length) * 100);
    const passed = pct >= 70;
    return (
      <SafeAreaView edges={['bottom']} style={[styles.safe, { backgroundColor: colors.background }]}>
        <ScrollView contentContainerStyle={styles.resultScroll}>
          <Card style={styles.resultCard}>
            <View
              style={[
                styles.trophyCircle,
                { backgroundColor: passed ? colors.successSoft : colors.warningSoft },
              ]}
            >
              <Ionicons
                name={passed ? 'trophy' : 'ribbon'}
                size={42}
                color={passed ? colors.success : colors.warning}
              />
            </View>

            <Text style={[styles.resultTitle, { color: colors.text }]}>
              {passed ? 'Great Job!' : 'Keep Practicing!'}
            </Text>
            <Text style={[styles.resultScore, { color: colors.primary }]}>
              {score} / {questions.length} ({pct}%)
            </Text>
            <Text style={[styles.resultSub, { color: colors.textSecondary }]}>
              {passed
                ? 'You have a strong grasp of this material.'
                : 'Review the flashcards and try again to boost your score!'}
            </Text>

            <Button title="Retake Quiz" onPress={handleRetake} style={styles.resultBtn} />
            <Button
              title="Back to Study Note"
              variant="outline"
              onPress={() => navigation.goBack()}
              style={styles.resultBtn}
            />
          </Card>
        </ScrollView>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView edges={['bottom']} style={[styles.safe, { backgroundColor: colors.background }]}>
      <ScrollView contentContainerStyle={styles.scroll}>
        <View style={styles.progressHeader}>
          <Text style={[styles.progressLabel, { color: colors.textSecondary }]}>
            Question {currentIdx + 1} of {questions.length}
          </Text>
          <Text style={[styles.scoreLive, { color: colors.primary }]}>Score: {score}</Text>
        </View>

        <View style={[styles.progressTrack, { backgroundColor: colors.surfaceElevated }]}>
          <View
            style={[
              styles.progressFill,
              { width: `${Math.max(8, progressPct)}%`, backgroundColor: colors.primary },
            ]}
          />
        </View>

        <Card style={styles.questionCard}>
          <Text style={[styles.questionText, { color: colors.text }]}>{currentQ.question}</Text>
        </Card>

        {currentQ.options.map((opt, idx) => {
          const isSelected = selectedOption === idx;
          const isCorrect = idx === currentQ.correctIndex;

          let bg = colors.surface;
          let border = colors.border;
          let textColor = colors.text;

          if (hasAnswered) {
            if (isCorrect) {
              bg = colors.successSoft;
              border = colors.success;
              textColor = colors.success;
            } else if (isSelected) {
              bg = colors.dangerSoft;
              border = colors.danger;
              textColor = colors.danger;
            }
          }

          return (
            <TouchableOpacity
              key={idx}
              activeOpacity={0.85}
              disabled={hasAnswered}
              onPress={() => handleSelect(idx)}
              style={[styles.optionBtn, { backgroundColor: bg, borderColor: border }]}
            >
              <View style={[styles.optionLetter, { backgroundColor: colors.surfaceElevated }]}>
                <Text style={[styles.optionLetterText, { color: colors.text }]}>
                  {String.fromCharCode(65 + idx)}
                </Text>
              </View>
              <Text style={[styles.optionText, { color: textColor }]}>{opt}</Text>
              {hasAnswered && isCorrect ? (
                <Ionicons name="checkmark-circle" size={20} color={colors.success} />
              ) : null}
              {hasAnswered && isSelected && !isCorrect ? (
                <Ionicons name="close-circle" size={20} color={colors.danger} />
              ) : null}
            </TouchableOpacity>
          );
        })}

        {hasAnswered ? (
          <Card
            style={[
              styles.feedbackCard,
              {
                backgroundColor:
                  selectedOption === currentQ.correctIndex
                    ? colors.successSoft
                    : colors.warningSoft,
                borderColor:
                  selectedOption === currentQ.correctIndex ? colors.success : colors.warning,
              },
            ]}
          >
            <Text style={[styles.feedbackTitle, { color: colors.text }]}>
              {selectedOption === currentQ.correctIndex ? 'Correct!' : 'Incorrect'}
            </Text>
            {currentQ.explanation ? (
              <Text style={[styles.feedbackBody, { color: colors.textSecondary }]}>
                {currentQ.explanation}
              </Text>
            ) : null}
          </Card>
        ) : null}

        {hasAnswered ? (
          <Button
            title={currentIdx + 1 < questions.length ? 'Next Question' : 'See Final Score'}
            onPress={handleNext}
            style={styles.nextBtn}
          />
        ) : null}
      </ScrollView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safe: { flex: 1 },
  scroll: { padding: 18, paddingBottom: 36 },
  progressHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  progressLabel: { fontSize: 13.5, fontWeight: '600' },
  scoreLive: { fontSize: 13.5, fontWeight: '700' },
  progressTrack: {
    height: 8,
    borderRadius: 4,
    overflow: 'hidden',
    marginBottom: 18,
  },
  progressFill: { height: '100%', borderRadius: 4 },
  questionCard: { marginBottom: 16, padding: 20 },
  questionText: { fontSize: 18, fontWeight: '700', lineHeight: 26 },
  optionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 14,
    borderRadius: 16,
    borderWidth: 1.5,
    marginBottom: 10,
  },
  optionLetter: {
    width: 30,
    height: 30,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  optionLetterText: { fontSize: 13.5, fontWeight: '700' },
  optionText: { flex: 1, fontSize: 15, fontWeight: '600', lineHeight: 21 },
  feedbackCard: { marginTop: 8, marginBottom: 14 },
  feedbackTitle: { fontSize: 15, fontWeight: '700', marginBottom: 4 },
  feedbackBody: { fontSize: 13.5, lineHeight: 20 },
  nextBtn: { marginTop: 4 },
  resultScroll: { flexGrow: 1, justifyContent: 'center', padding: 20 },
  resultCard: { alignItems: 'center', padding: 26 },
  trophyCircle: {
    width: 82,
    height: 82,
    borderRadius: 41,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
  },
  resultTitle: { fontSize: 24, fontWeight: '800', marginBottom: 6 },
  resultScore: { fontSize: 32, fontWeight: '800', marginBottom: 8 },
  resultSub: { fontSize: 14, textAlign: 'center', lineHeight: 20, marginBottom: 22 },
  resultBtn: { width: '100%', marginBottom: 10 },
});
