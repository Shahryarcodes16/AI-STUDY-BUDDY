import { ENV } from '../config/env';
import { Flashcard, QuizQuestion } from '../types';

export interface GeneratedStudyMaterial {
  title: string;
  summary: string;
  keyPoints: string[];
  flashcards: Flashcard[];
  quiz: QuizQuestion[];
}

interface GenerateInput {
  subject: string;
  textContent?: string;
  pdfBase64?: string;
  fileName?: string;
}

const GEMINI_MODELS = ['gemini-3.8-flash', 'gemini-3.5-flash-lite'];

function buildPrompt(subject: string, fileName?: string): string {
  return `You are an expert study assistant for students. Analyze the provided ${
    fileName ? `PDF document ("${fileName}")` : 'study notes'
  } for the subject "${subject || 'General'}".

Return ONLY valid JSON matching this exact structure (no markdown code fences, no extra commentary):
{
  "title": "Short descriptive title for these notes (max 8 words)",
  "summary": "Clear, well-structured 2-3 paragraph summary of the core concepts.",
  "keyPoints": [
    "Key takeaway 1",
    "Key takeaway 2",
    "Key takeaway 3",
    "Key takeaway 4",
    "Key takeaway 5"
  ],
  "flashcards": [
    {
      "question": "Focused question testing an important concept",
      "answer": "Concise, accurate answer"
    }
  ],
  "quiz": [
    {
      "question": "Multiple-choice question",
      "options": ["Option A", "Option B", "Option C", "Option D"],
      "correctIndex": 0,
      "explanation": "Brief explanation of why the correct option is right"
    }
  ]
}

Requirements:
- Generate 6 to 8 high-quality flashcards.
- Generate 5 multiple-choice quiz questions, each with exactly 4 options and correctIndex between 0 and 3.
- Keep language clear, accurate, and student-friendly.`;
}

function createId(prefix: string, index: number): string {
  return `${prefix}_${Date.now()}_${index}_${Math.random().toString(36).slice(2, 7)}`;
}

function normalizeResponse(raw: unknown, fallbackSubject: string): GeneratedStudyMaterial {
  const data = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>;

  const title =
    typeof data.title === 'string' && data.title.trim().length > 0
      ? data.title.trim()
      : `${fallbackSubject || 'Study'} Notes`;

  const summary =
    typeof data.summary === 'string' && data.summary.trim().length > 0
      ? data.summary.trim()
      : 'Summary generated from your uploaded study material.';

  const keyPoints = Array.isArray(data.keyPoints)
    ? data.keyPoints.filter((item): item is string => typeof item === 'string' && item.trim().length > 0)
    : [];

  const rawFlashcards = Array.isArray(data.flashcards) ? data.flashcards : [];
  const flashcards: Flashcard[] = rawFlashcards
    .map((card, idx): Flashcard | null => {
      const c = (card && typeof card === 'object' ? card : {}) as Record<string, unknown>;
      const question = typeof c.question === 'string' ? c.question.trim() : '';
      const answer = typeof c.answer === 'string' ? c.answer.trim() : '';
      if (!question || !answer) return null;
      return {
        id: createId('fc', idx),
        question,
        answer,
        bookmarked: false,
      };
    })
    .filter((item): item is Flashcard => item !== null);

  const rawQuiz = Array.isArray(data.quiz) ? data.quiz : [];
  const quiz: QuizQuestion[] = rawQuiz
    .map((q, idx): QuizQuestion | null => {
      const item = (q && typeof q === 'object' ? q : {}) as Record<string, unknown>;
      const question = typeof item.question === 'string' ? item.question.trim() : '';
      const opts = Array.isArray(item.options)
        ? item.options.filter((o): o is string => typeof o === 'string').slice(0, 4)
        : [];
      if (!question || opts.length < 4) return null;
      const rawIdx = typeof item.correctIndex === 'number' ? Math.round(item.correctIndex) : 0;
      const correctIndex = Math.max(0, Math.min(3, rawIdx));
      const explanation =
        typeof item.explanation === 'string' && item.explanation.trim().length > 0
          ? item.explanation.trim()
          : undefined;
      return {
        id: createId('qz', idx),
        question,
        options: [opts[0], opts[1], opts[2], opts[3]],
        correctIndex,
        explanation,
      };
    })
    .filter((item): item is QuizQuestion => item !== null);

  if (flashcards.length === 0 || quiz.length === 0) {
    throw new Error('AI returned incomplete flashcards or quiz. Please try again with more detailed notes.');
  }

  return {
    title,
    summary,
    keyPoints,
    flashcards,
    quiz,
  };
}

export async function generateStudyMaterial(input: GenerateInput): Promise<GeneratedStudyMaterial> {
  if (!ENV.GEMINI_API_KEY) {
    throw new Error('Gemini API key is missing. Set EXPO_PUBLIC_GEMINI_API_KEY in .env.');
  }

  const parts: Array<Record<string, unknown>> = [
    { text: buildPrompt(input.subject, input.fileName) },
  ];

  if (input.pdfBase64) {
    parts.push({
      inlineData: {
        mimeType: 'application/pdf',
        data: input.pdfBase64,
      },
    });
  }

  if (input.textContent && input.textContent.trim().length > 0) {
    parts.push({
      text: `Study Notes Content:\n${input.textContent.trim()}`,
    });
  }

  let lastError: Error | null = null;

  for (const model of GEMINI_MODELS) {
    try {
      const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(
        ENV.GEMINI_API_KEY
      )}`;

      const response = await fetch(url, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          contents: [{ role: 'user', parts }],
          generationConfig: {
            temperature: 0.4,
            responseMimeType: 'application/json',
          },
        }),
      });

      const payload = await response.json();

      if (!response.ok) {
        const message = payload?.error?.message || `Gemini API request failed (${response.status})`;
        lastError = new Error(message);
        if (response.status === 404) {
          continue;
        }
        throw lastError;
      }

      const textOutput: string | undefined =
        payload?.candidates?.[0]?.content?.parts?.[0]?.text;

      if (!textOutput) {
        throw new Error('Empty response received from Gemini.');
      }

      const cleaned = textOutput
        .replace(/^```json\s*/i, '')
        .replace(/^```\s*/i, '')
        .replace(/```$/i, '')
        .trim();

      const parsed = JSON.parse(cleaned);
      return normalizeResponse(parsed, input.subject);
    } catch (err) {
      lastError = err instanceof Error ? err : new Error('Failed to generate study material');
    }
  }

  throw lastError ?? new Error('Unable to reach Gemini API.');
}
