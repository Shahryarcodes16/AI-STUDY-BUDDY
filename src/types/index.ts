export interface Flashcard {
  id: string;
  question: string;
  answer: string;
  bookmarked?: boolean;
}

export interface QuizQuestion {
  id: string;
  question: string;
  options: [string, string, string, string];
  correctIndex: number;
  explanation?: string;
}

export interface QuizAttempt {
  score: number;
  total: number;
  percentage: number;
  attemptedAt: number;
}

export interface StudyNote {
  id: string;
  userId: string;
  title: string;
  subject: string;
  sourceType: 'text' | 'pdf';
  sourceFileName?: string;
  rawTextPreview?: string;
  summary: string;
  keyPoints: string[];
  flashcards: Flashcard[];
  quiz: QuizQuestion[];
  lastQuizAttempt?: QuizAttempt;
  createdAt: number;
  updatedAt: number;
  synced?: boolean;
}

export interface UserStats {
  streakDays: number;
  lastStudyDate: string | null; // YYYY-MM-DD
  flashcardsRevised: number;
  quizzesCompleted: number;
  totalQuizScore: number;
  totalQuizQuestions: number;
  recentAttempts: Array<{
    noteId: string;
    noteTitle: string;
    score: number;
    total: number;
    percentage: number;
    attemptedAt: number;
  }>;
}

export interface AppUser {
  uid: string;
  email: string;
  displayName: string;
}
