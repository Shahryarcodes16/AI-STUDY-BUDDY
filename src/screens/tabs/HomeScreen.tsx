import React, { useState } from 'react';
import {
  Alert,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import * as DocumentPicker from 'expo-document-picker';
import * as FileSystem from 'expo-file-system/legacy';
import { Ionicons } from '@expo/vector-icons';

import { useAuth } from '../../context/AuthContext';
import { useNotes } from '../../context/NotesContext';
import { useTheme } from '../../context/ThemeContext';
import { RootStackParamList } from '../../navigation/types';
import { generateStudyMaterial } from '../../services/aiService';
import { StudyNote } from '../../types';
import { Button } from '../../components/Button';
import { Card } from '../../components/Card';
import { EmptyState } from '../../components/EmptyState';
import { LoadingOverlay } from '../../components/LoadingOverlay';

const PRESET_SUBJECTS = ['General', 'Computer Science', 'Biology', 'Math', 'History', 'Literature'];

export const HomeScreen: React.FC = () => {
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const { colors } = useTheme();
  const { user } = useAuth();
  const { notes, stats, saveNote } = useNotes();

  const [subject, setSubject] = useState('General');
  const [customSubject, setCustomSubject] = useState('');
  const [notesText, setNotesText] = useState('');
  const [selectedPdf, setSelectedPdf] = useState<{ name: string; uri: string } | null>(null);
  const [generating, setGenerating] = useState(false);

  const activeSubject = customSubject.trim() || subject;

  const handlePickPdf = async () => {
    try {
      const result = await DocumentPicker.getDocumentAsync({
        type: 'application/pdf',
        copyToCacheDirectory: true,
      });

      if (result.canceled || !result.assets || result.assets.length === 0) {
        return;
      }

      const asset = result.assets[0];
      if (asset.size && asset.size > 15 * 1024 * 1024) {
        Alert.alert('File Too Large', 'Please choose a PDF smaller than 15 MB.');
        return;
      }

      setSelectedPdf({ name: asset.name, uri: asset.uri });
    } catch {
      Alert.alert('Picker Error', 'Could not open the PDF picker. Please try again.');
    }
  };

  const handleGenerate = async () => {
    if (!notesText.trim() && !selectedPdf) {
      Alert.alert('Add Study Material', 'Please paste your notes or upload a PDF file first.');
      return;
    }

    if (!user) return;

    setGenerating(true);
    try {
      let pdfBase64: string | undefined;
      if (selectedPdf) {
        pdfBase64 = await FileSystem.readAsStringAsync(selectedPdf.uri, {
          encoding: 'base64',
        });
      }

      const generated = await generateStudyMaterial({
        subject: activeSubject,
        textContent: notesText.trim() || undefined,
        pdfBase64,
        fileName: selectedPdf?.name,
      });

      const now = Date.now();
      const newNote: StudyNote = {
        id: `note_${now}_${Math.random().toString(36).slice(2, 7)}`,
        userId: user.uid,
        title: generated.title,
        subject: activeSubject,
        sourceType: selectedPdf ? 'pdf' : 'text',
        sourceFileName: selectedPdf?.name,
        rawTextPreview: notesText.trim().slice(0, 240) || undefined,
        summary: generated.summary,
        keyPoints: generated.keyPoints,
        flashcards: generated.flashcards,
        quiz: generated.quiz,
        createdAt: now,
        updatedAt: now,
      };

      const saved = await saveNote(newNote);
      setNotesText('');
      setSelectedPdf(null);
      setCustomSubject('');

      navigation.navigate('NoteDetail', { noteId: saved.id });
    } catch (err) {
      Alert.alert(
        'Generation Failed',
        err instanceof Error ? err.message : 'Something went wrong while generating AI content.'
      );
    } finally {
      setGenerating(false);
    }
  };

  const firstName = user?.displayName?.split(' ')[0] || 'Student';
  const recentNotes = notes.slice(0, 4);

  return (
    <SafeAreaView edges={['top']} style={[styles.safe, { backgroundColor: colors.background }]}>
      <LoadingOverlay visible={generating} message="Generating Summary, Flashcards & Quiz..." />

      <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
        <View style={styles.header}>
          <View>
            <Text style={[styles.greeting, { color: colors.textSecondary }]}>
              Hello, {firstName}
            </Text>
            <Text style={[styles.title, { color: colors.text }]}>Ready to study?</Text>
          </View>

          <View style={[styles.streakPill, { backgroundColor: colors.accentSoft }]}>
            <Ionicons name="flame" size={18} color={colors.accent} />
            <Text style={[styles.streakText, { color: colors.accent }]}>
              {stats.streakDays}d streak
            </Text>
          </View>
        </View>

        <Card style={styles.uploadCard}>
          <Text style={[styles.sectionTitle, { color: colors.text }]}>Upload Study Notes</Text>
          <Text style={[styles.sectionSub, { color: colors.textSecondary }]}>
            Paste text notes or attach a PDF. AI will create a summary, flashcards, and a quiz.
          </Text>

          <Text style={[styles.label, { color: colors.textSecondary }]}>Subject / Folder</Text>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.chipsRow}
          >
            {PRESET_SUBJECTS.map((item) => {
              const selected = !customSubject.trim() && subject === item;
              return (
                <TouchableOpacity
                  key={item}
                  onPress={() => {
                    setSubject(item);
                    setCustomSubject('');
                  }}
                  style={[
                    styles.chip,
                    {
                      backgroundColor: selected ? colors.primary : colors.surfaceElevated,
                      borderColor: selected ? colors.primary : colors.border,
                    },
                  ]}
                >
                  <Text
                    style={[
                      styles.chipText,
                      { color: selected ? '#FFFFFF' : colors.textSecondary },
                    ]}
                  >
                    {item}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </ScrollView>

          <TextInput
            placeholder="Or type a custom subject (e.g. Organic Chemistry)"
            placeholderTextColor={colors.textMuted}
            value={customSubject}
            onChangeText={setCustomSubject}
            style={[
              styles.customSubjectInput,
              {
                color: colors.text,
                backgroundColor: colors.surfaceElevated,
                borderColor: colors.border,
              },
            ]}
          />

          <Text style={[styles.label, { color: colors.textSecondary }]}>Notes Content</Text>
          <TextInput
            placeholder="Paste lecture notes, textbook excerpts, or key concepts here..."
            placeholderTextColor={colors.textMuted}
            value={notesText}
            onChangeText={setNotesText}
            multiline
            textAlignVertical="top"
            style={[
              styles.notesInput,
              {
                color: colors.text,
                backgroundColor: colors.surfaceElevated,
                borderColor: colors.border,
              },
            ]}
          />

          <View style={styles.pdfRow}>
            <TouchableOpacity
              onPress={handlePickPdf}
              style={[
                styles.pdfPickerBtn,
                { backgroundColor: colors.secondarySoft, borderColor: colors.secondary },
              ]}
            >
              <Ionicons name="document-attach-outline" size={20} color={colors.secondary} />
              <Text style={[styles.pdfPickerText, { color: colors.secondary }]}>
                {selectedPdf ? 'Change PDF' : 'Upload PDF'}
              </Text>
            </TouchableOpacity>

            {selectedPdf ? (
              <View style={[styles.pdfBadge, { backgroundColor: colors.primarySoft }]}>
                <Ionicons name="document-text" size={16} color={colors.primary} />
                <Text style={[styles.pdfName, { color: colors.primary }]} numberOfLines={1}>
                  {selectedPdf.name}
                </Text>
                <TouchableOpacity onPress={() => setSelectedPdf(null)}>
                  <Ionicons name="close-circle" size={18} color={colors.primary} />
                </TouchableOpacity>
              </View>
            ) : null}
          </View>

          <Button
            title="Generate AI Study Pack"
            onPress={handleGenerate}
            icon={<Ionicons name="sparkles" size={18} color="#FFFFFF" />}
          />
        </Card>

        <View style={styles.recentHeader}>
          <Text style={[styles.sectionTitle, { color: colors.text }]}>Recently Generated</Text>
          {notes.length > 0 ? (
            <TouchableOpacity onPress={() => navigation.navigate('MainTabs', { screen: 'Library' })}>
              <Text style={[styles.seeAll, { color: colors.primary }]}>See All</Text>
            </TouchableOpacity>
          ) : null}
        </View>

        {recentNotes.length === 0 ? (
          <Card>
            <EmptyState
              icon="book-outline"
              title="No study packs yet"
              subtitle="Paste your notes or pick a PDF above to generate your first AI summary, flashcards, and quiz."
            />
          </Card>
        ) : (
          recentNotes.map((note) => (
            <TouchableOpacity
              key={note.id}
              activeOpacity={0.85}
              onPress={() => navigation.navigate('NoteDetail', { noteId: note.id })}
            >
              <Card style={styles.noteCard}>
                <View style={styles.noteTopRow}>
                  <View style={[styles.subjectPill, { backgroundColor: colors.primarySoft }]}>
                    <Text style={[styles.subjectPillText, { color: colors.primary }]}>
                      {note.subject}
                    </Text>
                  </View>
                  <Text style={[styles.noteDate, { color: colors.textMuted }]}>
                    {new Date(note.createdAt).toLocaleDateString()}
                  </Text>
                </View>

                <Text style={[styles.noteTitle, { color: colors.text }]} numberOfLines={1}>
                  {note.title}
                </Text>
                <Text style={[styles.notePreview, { color: colors.textSecondary }]} numberOfLines={2}>
                  {note.summary}
                </Text>

                <View style={styles.noteMetaRow}>
                  <View style={styles.metaItem}>
                    <Ionicons name="layers-outline" size={14} color={colors.textMuted} />
                    <Text style={[styles.metaText, { color: colors.textMuted }]}>
                      {note.flashcards.length} cards
                    </Text>
                  </View>
                  <View style={styles.metaItem}>
                    <Ionicons name="help-circle-outline" size={14} color={colors.textMuted} />
                    <Text style={[styles.metaText, { color: colors.textMuted }]}>
                      {note.quiz.length} questions
                    </Text>
                  </View>
                  {note.lastQuizAttempt ? (
                    <View style={styles.metaItem}>
                      <Ionicons name="trophy-outline" size={14} color={colors.success} />
                      <Text style={[styles.metaText, { color: colors.success }]}>
                        {note.lastQuizAttempt.percentage}%
                      </Text>
                    </View>
                  ) : null}
                </View>
              </Card>
            </TouchableOpacity>
          ))
        )}
      </ScrollView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safe: { flex: 1 },
  scroll: { padding: 18, paddingBottom: 32 },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 18,
  },
  greeting: { fontSize: 14, fontWeight: '500' },
  title: { fontSize: 26, fontWeight: '800', letterSpacing: -0.4 },
  streakPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 20,
  },
  streakText: { fontSize: 13, fontWeight: '700' },
  uploadCard: { marginBottom: 22 },
  sectionTitle: { fontSize: 18, fontWeight: '700' },
  sectionSub: { fontSize: 13, marginTop: 4, marginBottom: 14, lineHeight: 18 },
  label: { fontSize: 12.5, fontWeight: '600', marginBottom: 8 },
  chipsRow: { gap: 8, paddingBottom: 10 },
  chip: {
    paddingHorizontal: 13,
    paddingVertical: 7,
    borderRadius: 20,
    borderWidth: 1,
  },
  chipText: { fontSize: 13, fontWeight: '600' },
  customSubjectInput: {
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 14,
    marginBottom: 14,
  },
  notesInput: {
    borderWidth: 1,
    borderRadius: 14,
    padding: 12,
    fontSize: 14.5,
    minHeight: 120,
    marginBottom: 12,
  },
  pdfRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginBottom: 14,
    flexWrap: 'wrap',
  },
  pdfPickerBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 12,
    borderWidth: 1,
  },
  pdfPickerText: { fontSize: 13.5, fontWeight: '700' },
  pdfBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 8,
    borderRadius: 12,
    maxWidth: '60%',
  },
  pdfName: { fontSize: 12.5, fontWeight: '600', flexShrink: 1 },
  recentHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  seeAll: { fontSize: 13.5, fontWeight: '700' },
  noteCard: { marginBottom: 12 },
  noteTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  subjectPill: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 10,
  },
  subjectPillText: { fontSize: 11.5, fontWeight: '700' },
  noteDate: { fontSize: 12 },
  noteTitle: { fontSize: 16, fontWeight: '700', marginBottom: 4 },
  notePreview: { fontSize: 13.5, lineHeight: 19, marginBottom: 10 },
  noteMetaRow: { flexDirection: 'row', gap: 14 },
  metaItem: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  metaText: { fontSize: 12, fontWeight: '500' },
});
