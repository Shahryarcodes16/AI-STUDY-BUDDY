import React, { useMemo, useState } from 'react';
import {
  Alert,
  FlatList,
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
import { Ionicons } from '@expo/vector-icons';

import { useNotes } from '../../context/NotesContext';
import { useTheme } from '../../context/ThemeContext';
import { RootStackParamList } from '../../navigation/types';
import { Card } from '../../components/Card';
import { EmptyState } from '../../components/EmptyState';

export const LibraryScreen: React.FC = () => {
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const { colors } = useTheme();
  const { notes, deleteNote, isLoadingNotes, refreshNotes } = useNotes();

  const [searchQuery, setSearchQuery] = useState('');
  const [selectedSubject, setSelectedSubject] = useState('All');

  const subjects = useMemo(() => {
    const unique = Array.from(new Set(notes.map((n) => n.subject))).sort();
    return ['All', ...unique];
  }, [notes]);

  const filteredNotes = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return notes.filter((note) => {
      const matchesSubject = selectedSubject === 'All' || note.subject === selectedSubject;
      if (!matchesSubject) return false;
      if (!q) return true;
      return (
        note.title.toLowerCase().includes(q) ||
        note.subject.toLowerCase().includes(q) ||
        note.summary.toLowerCase().includes(q)
      );
    });
  }, [notes, searchQuery, selectedSubject]);

  const confirmDelete = (noteId: string, title: string) => {
    Alert.alert(
      'Delete Note',
      `Are you sure you want to delete "${title}"?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: () => deleteNote(noteId),
        },
      ]
    );
  };

  return (
    <SafeAreaView edges={['top']} style={[styles.safe, { backgroundColor: colors.background }]}>
      <View style={styles.topSection}>
        <Text style={[styles.title, { color: colors.text }]}>Study Library</Text>
        <Text style={[styles.subtitle, { color: colors.textSecondary }]}>
          {notes.length} {notes.length === 1 ? 'note' : 'notes'} saved (available offline)
        </Text>

        <View
          style={[
            styles.searchBox,
            { backgroundColor: colors.surface, borderColor: colors.border },
          ]}
        >
          <Ionicons name="search" size={18} color={colors.textMuted} />
          <TextInput
            placeholder="Search notes, subjects, or topics..."
            placeholderTextColor={colors.textMuted}
            value={searchQuery}
            onChangeText={setSearchQuery}
            style={[styles.searchInput, { color: colors.text }]}
          />
          {searchQuery ? (
            <TouchableOpacity onPress={() => setSearchQuery('')}>
              <Ionicons name="close-circle" size={18} color={colors.textMuted} />
            </TouchableOpacity>
          ) : null}
        </View>

        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.foldersRow}
        >
          {subjects.map((subj) => {
            const active = selectedSubject === subj;
            return (
              <TouchableOpacity
                key={subj}
                onPress={() => setSelectedSubject(subj)}
                style={[
                  styles.folderChip,
                  {
                    backgroundColor: active ? colors.primary : colors.surface,
                    borderColor: active ? colors.primary : colors.border,
                  },
                ]}
              >
                <Ionicons
                  name={subj === 'All' ? 'albums-outline' : 'folder-outline'}
                  size={14}
                  color={active ? '#FFFFFF' : colors.textSecondary}
                />
                <Text
                  style={[
                    styles.folderText,
                    { color: active ? '#FFFFFF' : colors.textSecondary },
                  ]}
                >
                  {subj}
                </Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>
      </View>

      <FlatList
        data={filteredNotes}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.list}
        refreshing={isLoadingNotes}
        onRefresh={refreshNotes}
        ListEmptyComponent={
          <Card>
            <EmptyState
              icon="folder-open-outline"
              title={searchQuery ? 'No matching notes' : 'Your library is empty'}
              subtitle={
                searchQuery
                  ? 'Try a different keyword or clear the subject filter.'
                  : 'Generated notes from the Home tab will appear here for offline & cloud access.'
              }
            />
          </Card>
        }
        renderItem={({ item }) => (
          <TouchableOpacity
            activeOpacity={0.85}
            onPress={() => navigation.navigate('NoteDetail', { noteId: item.id })}
          >
            <Card style={styles.noteCard}>
              <View style={styles.cardHeader}>
                <View style={styles.badges}>
                  <View style={[styles.badge, { backgroundColor: colors.primarySoft }]}>
                    <Text style={[styles.badgeText, { color: colors.primary }]}>
                      {item.subject}
                    </Text>
                  </View>
                  <View style={[styles.badge, { backgroundColor: colors.secondarySoft }]}>
                    <Text style={[styles.badgeText, { color: colors.secondary }]}>
                      {item.sourceType.toUpperCase()}
                    </Text>
                  </View>
                </View>

                <TouchableOpacity
                  hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                  onPress={() => confirmDelete(item.id, item.title)}
                >
                  <Ionicons name="trash-outline" size={19} color={colors.danger} />
                </TouchableOpacity>
              </View>

              <Text style={[styles.noteTitle, { color: colors.text }]}>{item.title}</Text>
              <Text style={[styles.noteSummary, { color: colors.textSecondary }]} numberOfLines={2}>
                {item.summary}
              </Text>

              <View style={styles.cardFooter}>
                <Text style={[styles.footerMeta, { color: colors.textMuted }]}>
                  {item.flashcards.length} flashcards • {item.quiz.length} quiz Qs
                </Text>
                {item.lastQuizAttempt ? (
                  <Text style={[styles.scoreTag, { color: colors.success }]}>
                    Best: {item.lastQuizAttempt.percentage}%
                  </Text>
                ) : null}
              </View>
            </Card>
          </TouchableOpacity>
        )}
      />
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safe: { flex: 1 },
  topSection: { paddingHorizontal: 18, paddingTop: 14 },
  title: { fontSize: 26, fontWeight: '800', letterSpacing: -0.4 },
  subtitle: { fontSize: 13, marginTop: 2, marginBottom: 14 },
  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderRadius: 14,
    paddingHorizontal: 12,
    gap: 8,
    marginBottom: 12,
  },
  searchInput: { flex: 1, paddingVertical: 11, fontSize: 14.5 },
  foldersRow: { gap: 8, paddingBottom: 10 },
  folderChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 20,
    borderWidth: 1,
  },
  folderText: { fontSize: 13, fontWeight: '600' },
  list: { padding: 18, paddingTop: 6, paddingBottom: 30 },
  noteCard: { marginBottom: 12 },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  badges: { flexDirection: 'row', gap: 6 },
  badge: { paddingHorizontal: 9, paddingVertical: 4, borderRadius: 8 },
  badgeText: { fontSize: 11, fontWeight: '700' },
  noteTitle: { fontSize: 16.5, fontWeight: '700', marginBottom: 4 },
  noteSummary: { fontSize: 13.5, lineHeight: 19, marginBottom: 10 },
  cardFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  footerMeta: { fontSize: 12, fontWeight: '500' },
  scoreTag: { fontSize: 12.5, fontWeight: '700' },
});
