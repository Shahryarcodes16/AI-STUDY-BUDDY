import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { useAuth } from './AuthContext';
import { fetchUserNotes, persistNote, removeNote } from '../services/notesService';
import {
  computeNextStreak,
  DEFAULT_STATS,
  loadUserStats,
  saveUserStats,
} from '../services/statsService';
import { StudyNote, UserStats } from '../types';

interface NotesContextValue {
  notes: StudyNote[];
  stats: UserStats;
  isLoadingNotes: boolean;
  refreshNotes: () => Promise<void>;
  saveNote: (note: StudyNote) => Promise<StudyNote>;
  deleteNote: (noteId: string) => Promise<void>;
  toggleFlashcardBookmark: (noteId: string, flashcardId: string) => Promise<void>;
  recordFlashcardRevised: (count?: number) => Promise<void>;
  recordQuizAttempt: (noteId: string, score: number, total: number) => Promise<void>;
  getNoteById: (noteId: string) => StudyNote | undefined;
}

const NotesContext = createContext<NotesContextValue | undefined>(undefined);

export const NotesProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user } = useAuth();
  const [notes, setNotes] = useState<StudyNote[]>([]);
  const [stats, setStats] = useState<UserStats>(DEFAULT_STATS);
  const [isLoadingNotes, setIsLoadingNotes] = useState(false);

  const refreshNotes = useCallback(async () => {
    if (!user) {
      setNotes([]);
      setStats(DEFAULT_STATS);
      return;
    }
    setIsLoadingNotes(true);
    try {
      const [loadedNotes, loadedStats] = await Promise.all([
        fetchUserNotes(user.uid),
        loadUserStats(user.uid),
      ]);
      setNotes(loadedNotes);
      setStats(loadedStats);
    } finally {
      setIsLoadingNotes(false);
    }
  }, [user]);

  useEffect(() => {
    refreshNotes();
  }, [refreshNotes]);

  const saveNote = useCallback(
    async (note: StudyNote): Promise<StudyNote> => {
      if (!user) throw new Error('You must be signed in to save notes.');
      const saved = await persistNote(user.uid, note);
      setNotes((prev) => [saved, ...prev.filter((n) => n.id !== saved.id)].sort((a, b) => b.createdAt - a.createdAt));

      // Update daily streak when generating/saving a note
      const streakUpdate = computeNextStreak(stats);
      const nextStats: UserStats = {
        ...stats,
        ...streakUpdate,
      };
      setStats(nextStats);
      await saveUserStats(user.uid, nextStats);

      return saved;
    },
    [user, stats]
  );

  const deleteNote = useCallback(
    async (noteId: string) => {
      if (!user) return;
      await removeNote(user.uid, noteId);
      setNotes((prev) => prev.filter((n) => n.id !== noteId));
    },
    [user]
  );

  const toggleFlashcardBookmark = useCallback(
    async (noteId: string, flashcardId: string) => {
      if (!user) return;
      const target = notes.find((n) => n.id === noteId);
      if (!target) return;

      const updatedNote: StudyNote = {
        ...target,
        updatedAt: Date.now(),
        flashcards: target.flashcards.map((fc) =>
          fc.id === flashcardId ? { ...fc, bookmarked: !fc.bookmarked } : fc
        ),
      };

      setNotes((prev) => prev.map((n) => (n.id === noteId ? updatedNote : n)));
      await persistNote(user.uid, updatedNote);
    },
    [user, notes]
  );

  const recordFlashcardRevised = useCallback(
    async (count = 1) => {
      if (!user) return;
      const streakUpdate = computeNextStreak(stats);
      const nextStats: UserStats = {
        ...stats,
        ...streakUpdate,
        flashcardsRevised: stats.flashcardsRevised + count,
      };
      setStats(nextStats);
      await saveUserStats(user.uid, nextStats);
    },
    [user, stats]
  );

  const recordQuizAttempt = useCallback(
    async (noteId: string, score: number, total: number) => {
      if (!user) return;
      const percentage = total > 0 ? Math.round((score / total) * 100) : 0;
      const attemptedAt = Date.now();
      const target = notes.find((n) => n.id === noteId);

      if (target) {
        const updatedNote: StudyNote = {
          ...target,
          updatedAt: attemptedAt,
          lastQuizAttempt: { score, total, percentage, attemptedAt },
        };
        setNotes((prev) => prev.map((n) => (n.id === noteId ? updatedNote : n)));
        await persistNote(user.uid, updatedNote);
      }

      const streakUpdate = computeNextStreak(stats);
      const nextStats: UserStats = {
        ...stats,
        ...streakUpdate,
        quizzesCompleted: stats.quizzesCompleted + 1,
        totalQuizScore: stats.totalQuizScore + score,
        totalQuizQuestions: stats.totalQuizQuestions + total,
        recentAttempts: [
          {
            noteId,
            noteTitle: target?.title ?? 'Study Quiz',
            score,
            total,
            percentage,
            attemptedAt,
          },
          ...stats.recentAttempts,
        ].slice(0, 10),
      };
      setStats(nextStats);
      await saveUserStats(user.uid, nextStats);
    },
    [user, notes, stats]
  );

  const getNoteById = useCallback(
    (noteId: string) => notes.find((n) => n.id === noteId),
    [notes]
  );

  return (
    <NotesContext.Provider
      value={{
        notes,
        stats,
        isLoadingNotes,
        refreshNotes,
        saveNote,
        deleteNote,
        toggleFlashcardBookmark,
        recordFlashcardRevised,
        recordQuizAttempt,
        getNoteById,
      }}
    >
      {children}
    </NotesContext.Provider>
  );
};

export const useNotes = (): NotesContextValue => {
  const ctx = useContext(NotesContext);
  if (!ctx) {
    throw new Error('useNotes must be used inside NotesProvider');
  }
  return ctx;
};
