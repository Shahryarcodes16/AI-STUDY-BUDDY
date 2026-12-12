# AI Study Buddy

A React Native (Expo) mobile application that turns student notes (text or PDF) into AI-generated summaries, swipeable flashcards, and multiple-choice quizzes using the Gemini API, Firebase Authentication, Cloud Firestore, and AsyncStorage for offline access.

## Features

- **Firebase Authentication**: Login, Sign Up, Forgot Password, Logout, and persisted login state.
- **AI Study Pack Generator (Gemini Fetch API)**: Paste text notes or upload a PDF document to generate a structured summary, key takeaways, flashcards, and a 4-option MCQ quiz.
- **Library & Notes Management**: Organize notes by Subject/Folder, search across notes, delete notes, and access saved notes offline via `AsyncStorage`.
- **Interactive Flashcards**: Swipeable flashcard deck, tap-to-flip Q&A, bookmark important cards, filter bookmarked cards, and shuffle.
- **Quiz Mode**: Multiple-choice questions with instant answer feedback, explanations, and final score tracking.
- **Progress & Streak**: Daily study streak, total flashcards revised, quizzes completed, and average quiz score.
- **Dark & Light Mode**: Persistent theme toggle in Profile.

## Setup

1. Install dependencies:
   ```bash
   npm install
   ```
2. Configure environment variables in `.env` (see `.env.example`):
   - `EXPO_PUBLIC_GEMINI_API_KEY` is already configured.
   - Add your Firebase Web App credentials (`EXPO_PUBLIC_FIREBASE_*`) from Firebase Console -> Project Settings -> Your apps.
   - Enable **Email/Password** in Firebase Authentication and create a **Cloud Firestore** database.
3. Start the Expo development server:
   ```bash
   npx expo start
   ```
