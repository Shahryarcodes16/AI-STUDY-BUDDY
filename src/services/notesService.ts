import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  collection,
  deleteDoc,
  doc,
  getDocs,
  orderBy,
  query,
  setDoc,
} from 'firebase/firestore';
import { db } from '../config/firebase';
import { StudyNote } from '../types';

const notesCacheKey = (userId: string) => `@ai_study_buddy_notes_${userId}`;

export async function loadCachedNotes(userId: string): Promise<StudyNote[]> {
  try {
    const raw = await AsyncStorage.getItem(notesCacheKey(userId));
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export async function saveCachedNotes(userId: string, notes: StudyNote[]): Promise<void> {
  try {
    await AsyncStorage.setItem(notesCacheKey(userId), JSON.stringify(notes));
  } catch {
    // Ignore AsyncStorage write errors
  }
}

export async function fetchUserNotes(userId: string): Promise<StudyNote[]> {
  const cached = await loadCachedNotes(userId);

  if (!db) {
    return cached;
  }

  try {
    const notesRef = collection(db, 'users', userId, 'notes');
    const q = query(notesRef, orderBy('createdAt', 'desc'));
    const snapshot = await getDocs(q);

    const remoteNotes: StudyNote[] = snapshot.docs.map((docSnap) => ({
      ...(docSnap.data() as StudyNote),
      id: docSnap.id,
      synced: true,
    }));

    // Preserve any unsynced local-only notes while offline
    const remoteIds = new Set(remoteNotes.map((n) => n.id));
    const unsyncedLocal = cached.filter((n) => !n.synced && !remoteIds.has(n.id));
    const merged = [...unsyncedLocal, ...remoteNotes].sort((a, b) => b.createdAt - a.createdAt);

    await saveCachedNotes(userId, merged);
    return merged;
  } catch {
    // Offline fallback to AsyncStorage
    return cached;
  }
}

export async function persistNote(userId: string, note: StudyNote): Promise<StudyNote> {
  const existing = await loadCachedNotes(userId);
  let savedNote: StudyNote = { ...note, synced: false };

  if (db) {
    try {
      const noteRef = doc(db, 'users', userId, 'notes', note.id);
      await setDoc(noteRef, { ...note, synced: true }, { merge: true });
      savedNote = { ...note, synced: true };
    } catch {
      // Keep synced: false for offline cache
    }
  }

  const nextList = [savedNote, ...existing.filter((n) => n.id !== savedNote.id)].sort(
    (a, b) => b.createdAt - a.createdAt
  );
  await saveCachedNotes(userId, nextList);
  return savedNote;
}

export async function removeNote(userId: string, noteId: string): Promise<void> {
  const existing = await loadCachedNotes(userId);
  const filtered = existing.filter((n) => n.id !== noteId);
  await saveCachedNotes(userId, filtered);

  if (db) {
    try {
      await deleteDoc(doc(db, 'users', userId, 'notes', noteId));
    } catch {
      // Will stay removed locally
    }
  }
}
