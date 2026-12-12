import AsyncStorage from '@react-native-async-storage/async-storage';
import { doc, getDoc, setDoc } from 'firebase/firestore';
import { db } from '../config/firebase';
import { UserStats } from '../types';

const statsCacheKey = (userId: string) => `@ai_study_buddy_stats_${userId}`;

export const DEFAULT_STATS: UserStats = {
  streakDays: 0,
  lastStudyDate: null,
  flashcardsRevised: 0,
  quizzesCompleted: 0,
  totalQuizScore: 0,
  totalQuizQuestions: 0,
  recentAttempts: [],
};

function getDateString(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function getYesterdayString(): string {
  const d = new Date();
  d.setDate(d.getDate() - 1);
  return getDateString(d);
}

export function computeNextStreak(current: UserStats): Pick<UserStats, 'streakDays' | 'lastStudyDate'> {
  const today = getDateString(new Date());
  if (current.lastStudyDate === today) {
    return { streakDays: current.streakDays || 1, lastStudyDate: today };
  }
  if (current.lastStudyDate === getYesterdayString()) {
    return { streakDays: current.streakDays + 1, lastStudyDate: today };
  }
  return { streakDays: 1, lastStudyDate: today };
}

export async function loadUserStats(userId: string): Promise<UserStats> {
  let localStats: UserStats = DEFAULT_STATS;
  try {
    const raw = await AsyncStorage.getItem(statsCacheKey(userId));
    if (raw) {
      localStats = { ...DEFAULT_STATS, ...JSON.parse(raw) };
    }
  } catch {
    // Ignore parse errors
  }

  if (!db) return localStats;

  try {
    const statsRef = doc(db, 'users', userId, 'meta', 'stats');
    const snap = await getDoc(statsRef);
    if (snap.exists()) {
      const remote = { ...DEFAULT_STATS, ...(snap.data() as Partial<UserStats>) };
      await AsyncStorage.setItem(statsCacheKey(userId), JSON.stringify(remote));
      return remote;
    }
  } catch {
    // Offline fallback
  }

  return localStats;
}

export async function saveUserStats(userId: string, stats: UserStats): Promise<void> {
  try {
    await AsyncStorage.setItem(statsCacheKey(userId), JSON.stringify(stats));
  } catch {
    // Ignore storage errors
  }

  if (db) {
    try {
      await setDoc(doc(db, 'users', userId, 'meta', 'stats'), stats, { merge: true });
    } catch {
      // Offline fallback
    }
  }
}
